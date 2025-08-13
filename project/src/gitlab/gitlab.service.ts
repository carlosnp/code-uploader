import { HttpService } from '@nestjs/axios';
import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { AxiosError } from 'axios';
import {
  Observable,
  map,
  catchError,
  firstValueFrom,
  of,
  switchMap,
  combineLatest,
} from 'rxjs';
import {
  CommitAction,
  CreateCommitPayload,
  FileExistsPayload,
  HandlerErrorResult,
  ManifestData,
  RepoInfo,
  VerifyGitlabPayload,
  GitlabProject,
  GitlabFileContent,
  GitlabCommit,
} from './models';

@Injectable()
export class GitlabService {
  private readonly logger = new Logger(GitlabService.name);
  private readonly gitlabToken: string;
  private readonly baseURL = 'https://gitlab.com/api/v4/';
  /**
   * Servicio para interactuar con la API de GitLab.
   * Permite guardar manifiestos de infraestructura en un repositorio de GitLab.
   * @param httpService - Servicio HTTP para realizar peticiones a la API de GitLab.
   * @param configService - Servicio de configuración para obtener el token de acceso y host de GitLab.
   * @throws Error si el token de acceso de GitLab no está configurado`
   */
  constructor(
    private readonly httpService: HttpService,
    private readonly configService: ConfigService,
  ) {
    const token = this.configService.get<string>('GITLAB_ACCESS_TOKEN');
    if (!token) {
      this.logger.error('Token de acceso a GitLab NO está configurado.');
    } else {
      this.logger.verbose('Token de acceso a GitLab configurado.');
      this.gitlabToken = token;
    }
  }
  getConfig() {
    const config = {
      baseURL: this.baseURL,
      headers: {
        'Private-Token': this.gitlabToken,
      },
    };
    return config;
  }
  /**
   * Verifica si un proyecto existe en GitLab.
   * @param projectId id del proyecto en GitLab
   * @returns booleano indicando si el proyecto existe o no
   * @throws Error si ocurre un error al verificar el proyecto.
   */
  async verifyGitlab(projectId: string): Promise<VerifyGitlabPayload> {
    return firstValueFrom(this.verifyRepository(projectId));
  }
  /**
   * Verifica si un archivo existe en el repositorio de GitLab.
   *  Si el archivo no existe, devuelve false.
   *  Si el archivo existe, devuelve true.
   * @param projectId id del proyecto en GitLab
   * @param branch rama del proyecto en GitLab
   * @param filePath archivo a verificar
   * @returns booleano indicando si el archivo existe o no
   */
  async fileExists(
    projectId: string,
    branch: string,
    filePath: string,
  ): Promise<FileExistsPayload> {
    return firstValueFrom(
      this.checkRepositoryFile(projectId, branch, filePath),
    );
  }
  /**
   * Crea un commit en el repositorio de GitLab.
   * @param {string} projectId id del proyecto en GitLab
   * @param {string} branch rama del proyecto en GitLab
   * @param {string} commitMessage mensaje del commit
   * @param {CommitAction} commitAction acción del commit (crear o actualizar un archivo)
   * @throws Error si ocurre un error al crear el commit en GitLab.
   */
  async createCommit(
    projectId: string,
    branch: string,
    commitMessage: string,
    commitAction: CommitAction,
  ): Promise<CreateCommitPayload> {
    return firstValueFrom(
      this.doCommit(projectId, branch, commitMessage, commitAction),
    );
  }
  /**
   * Verifica el repositorio y guarda el manifiesto en el repositorio de GitLab.
   * @param manifest manifiesto a guardar
   * @param repoInfo información del repositorio donde se guardará el manifiesto
   */
  saveManifest(manifest: ManifestData, repoInfo: RepoInfo) {
    const result$ = this.verifyRepository(repoInfo.projectId).pipe(
      switchMap(() => this.save(manifest, repoInfo)),
    );
    return firstValueFrom(result$);
  }
  /**
   * Guarda los manifiestos de infraestructura en el repositorio de GitLab.
   * Crea un commit para cada uno de los manifiestos proporcionados.
   * @param manifests manifiestos a guardar
   * @param repoInfo información del repositorio donde se guardarán los manifiestos
   * @returns void
   */
  saveManifests(manifests: ManifestData[], repoInfo: RepoInfo) {
    const actions = manifests.map((manifest) =>
      this.getCommitAction(manifest, repoInfo),
    );
    const today = new Date();
    const commitMessage = `Crear/Actualizar repositorio ${today.toISOString()}`;
    const result$ = this.verifyRepository(repoInfo.projectId).pipe(
      switchMap(() => combineLatest(actions)),
      switchMap((actions) =>
        this.doCommitGroup(
          repoInfo.projectId,
          repoInfo.branch,
          commitMessage,
          actions,
        ),
      ),
    );
    return firstValueFrom(result$);
  }
  /**
   * Verifica si un proyecto existe en GitLab.
   * @param {string} projectId id del proyecto en GitLab
   * @returns {Observable<VerifyGitlabPayload>}
   */
  private verifyRepository(projectId: string): Observable<VerifyGitlabPayload> {
    const encodedProjectId = encodeURIComponent(projectId);
    const url = `projects/${encodedProjectId}`;
    // Objeto de configuración para la petición
    const requestConfig = { ...this.getConfig() };
    const result$ = this.httpService
      .get<GitlabProject>(url, requestConfig)
      .pipe(
        map((response) => {
          const data = response.data;
          const message = `Existe el repositorio ${projectId}`;
          this.logger.log(message);
          return {
            data: {
              id: data.id,
              name: data.name,
              project: projectId,
            },
          };
        }),
        catchError((error) => {
          const handlerError = this.handlerError(error);
          const message = `Ops! Ocurrio un error. ${handlerError.message}`;
          this.logger.error(message);
          const err = {
            error: handlerError,
          };
          return of(err);
        }),
      );
    return result$;
  }
  /**
   * Verifica si un archivo existe en el repositorio de GitLab.
   * @param projectId id del proyecto en GitLab
   * @param branch rama del proyecto en GitLab
   * @param filePath archivo a verificar
   * @returns {Observable<FileExistsPayload>}
   */
  private checkRepositoryFile(
    projectId: string,
    branch: string,
    filePath: string,
  ): Observable<FileExistsPayload> {
    const encodedProjectId = encodeURIComponent(projectId);
    const encodedPath = encodeURIComponent(filePath);
    const url = `projects/${encodedProjectId}/repository/files/${encodedPath}?ref=${branch}`;
    const requestConfig = { ...this.getConfig() };
    const result$ = this.httpService
      .get<GitlabFileContent>(url, requestConfig)
      .pipe(
        map((response) => {
          const data = response.data;
          const result = {
            branch: data.ref,
            fileName: data.file_name,
            filePath: data.file_path,
          };
          const message = `Existe el archivo ${filePath}, en el repositorio ${projectId}`;
          this.logger.log(message);
          return { data: result };
        }),
        catchError((error) => {
          const handlerError = this.handlerError(error);
          const message = `Ops! Ocurrio un error. ${handlerError.message}`;
          this.logger.error(message);
          return of({ error: handlerError });
        }),
      );
    return result$;
  }
  /**
   * Crea un commit en el repositorio de GitLab.
   * @param {string} projectId id del proyecto en GitLab
   * @param {string} branch rama del proyecto en GitLab
   * @param {string} commitMessage mensaje del commit
   * @param {CommitAction} commitAction acción del commit (crear o actualizar un archivo)
   * @throws Error si ocurre un error al crear el commit en GitLab.
   */
  private doCommit(
    projectId: string,
    branch: string,
    commitMessage: string,
    commitAction: CommitAction,
  ): Observable<CreateCommitPayload> {
    const encodedProjectId = encodeURIComponent(projectId);
    const url = `projects/${encodedProjectId}/repository/commits`;
    const requestConfig = { ...this.getConfig() };
    const data = {
      branch,
      commit_message: commitMessage,
      actions: [commitAction],
    };
    const result$ = this.httpService
      .post<GitlabCommit>(url, data, requestConfig)
      .pipe(
        map((response) => {
          const data = response.data;
          const message = `${commitAction.action}: ${commitAction.file_path}`;
          const result = {
            commitId: data.id,
            commitMessage,
            project: projectId,
            branch,
            action: commitAction.action,
            filePath: commitAction.file_path,
          };
          this.logger.log(message);
          return { data: result };
        }),
        catchError((error) => {
          const handlerError = this.handlerError(error);
          const err = { error: handlerError };
          const message = `Ops! Ocurrio un error. ${handlerError.message}`;
          this.logger.error(message);
          return of(err);
        }),
      );
    return result$;
  }
  /**
   * Crea un commit en el repositorio de GitLab para un grupo de archivos
   * @param {string} projectId id del proyecto en GitLab
   * @param {string} branch rama del proyecto en GitLab
   * @param {string} commitMessage mensaje del commit
   * @param {CommitAction} commitAction acción del commit (crear o actualizar un archivo)
   * @throws Error si ocurre un error al crear el commit en GitLab.
   */
  private doCommitGroup(
    projectId: string,
    branch: string,
    commitMessage: string,
    commitActions: CommitAction[],
  ) {
    const encodedProjectId = encodeURIComponent(projectId);
    const url = `projects/${encodedProjectId}/repository/commits`;
    const requestConfig = { ...this.getConfig() };
    const data = {
      branch,
      commit_message: commitMessage,
      actions: commitActions,
    };
    const result$ = this.httpService
      .post<GitlabCommit>(url, data, requestConfig)
      .pipe(
        map((response) => {
          const responseData = response.data;
          const result = {
            commitId: responseData.id,
            commitMessage,
            project: projectId,
            branch,
            actions: commitActions,
          };
          this.logger.log(commitMessage);
          return { data: result };
        }),
        catchError((error) => {
          const handlerError = this.handlerError(error);
          const err = { error: handlerError };
          const message = `Ops! Ocurrio un error. ${handlerError.message}`;
          this.logger.error(message);
          return of(err);
        }),
      );
    return result$;
  }
  /**
   * Guarda un manifiesto en el repositorio de GitLab.
   * @param manifest manifiesto a guardar
   * @param repoInfo información del repositorio donde se guardará el manifiesto
   */
  private save(manifest: ManifestData, repoInfo: RepoInfo) {
    const result$ = this.checkRepositoryFile(
      repoInfo.projectId,
      repoInfo.branch,
      manifest.path,
    ).pipe(
      map((res) => {
        const condition = res.data && !res.error;
        const action = condition ? 'update' : 'create';
        const commitAction: CommitAction = {
          action: action,
          file_path: manifest.path,
          content: manifest.content,
        };
        const today = new Date();
        const typeMsg = condition ? 'Actualizar' : 'Crear';
        const commitMessage = `feat: ${typeMsg} manifiesto ${manifest.path}. ${today.toISOString()}`;
        return { commitAction, commitMessage };
      }),
      switchMap(({ commitMessage, commitAction }) =>
        this.doCommit(
          repoInfo.projectId,
          repoInfo.branch,
          commitMessage,
          commitAction,
        ),
      ),
    );
    return result$;
  }
  /**
   * Obtiene la accion del commit
   * @param manifest
   * @param repoInfo
   */
  getCommitAction(manifest: ManifestData, repoInfo: RepoInfo) {
    const result$ = this.checkRepositoryFile(
      repoInfo.projectId,
      repoInfo.branch,
      manifest.path,
    ).pipe(
      map((res) => {
        const condition = res.data && !res.error;
        const commitAction: CommitAction = {
          action: condition ? 'update' : 'create',
          file_path: manifest.path,
          content: manifest.content,
        };
        return commitAction;
      }),
    );
    return result$;
  }
  /**
   * Maneja los errores de las peticiones a la API de GitLab.
   * Extrae información relevante del error para facilitar el diagnóstico.
   * @param error error lanzado por Axios
   * @returns objeto con información del error
   */
  handlerError(error: unknown): HandlerErrorResult {
    const axiosError = error as AxiosError;
    const code =
      typeof error === 'object' && error !== null && 'code' in error
        ? (error as { code?: string }).code
        : undefined;
    const message =
      typeof error === 'object' && error !== null && 'message' in error
        ? ((error as { message?: string }).message ?? 'Unknown error')
        : 'Unknown error';
    const status = axiosError.status;
    if (axiosError.response) {
      const status = axiosError.response?.status || 500;
      const data = axiosError.response.data
        ? (axiosError.response.data as Record<string, any>)
        : {};
      return {
        code: code,
        message: message,
        status: status,
        data: data,
      };
    }
    return {
      code: code,
      message: message,
      status: status,
      data: {},
    };
  }
}
