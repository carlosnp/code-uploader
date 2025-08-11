import { HttpService } from '@nestjs/axios';
import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { AxiosError } from 'axios';
import {
  CommitAction,
  CreateCommitPayload,
  FileExistsPayload,
  HandlerErrorResult,
  ManifestData,
  ManifestPayload,
  ManifestType,
  RepoInfo,
  VerifyGitlabPayload,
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
  /**
   * Verifica si un proyecto existe en GitLab.
   * @param projectId id del proyecto en GitLab
   * @returns booleano indicando si el proyecto existe o no
   * @throws Error si ocurre un error al verificar el proyecto.
   */
  async verifyGitlab(projectId: string): Promise<VerifyGitlabPayload> {
    const encodedProjectId = encodeURIComponent(projectId);
    const url = `projects/${encodedProjectId}`;
    try {
      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      const request = await this.httpService.axiosRef.request({
        baseURL: this.baseURL,
        headers: {
          'Private-Token': this.gitlabToken,
        },
        url: url,
        method: 'get',
      });
      const data = request.data as Record<string, unknown>;
      const message = `Existe el repositorio ${projectId}`;
      // console.log('Repositorio verificado:', data);
      const result = {
        exist: true,
        data: {
          id: data['id'] as string | number,
          name: data['name'] as string,
          project: projectId,
        },
        error: undefined,
      };
      this.logger.log(message);
      return result;
    } catch (error) {
      const handlerError = this.handlerError(error);
      const message = `Ops! Ocurrio un error. ${handlerError.message}`;
      const err = {
        exist: false,
        data: undefined,
        error: handlerError,
      };
      this.logger.error(message);
      return err;
    }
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
    try {
      const encodedProjectId = encodeURIComponent(projectId);
      const encodedPath = encodeURIComponent(filePath);
      const url = `projects/${encodedProjectId}/repository/files/${encodedPath}?ref=${branch}`;

      const request = await this.httpService.axiosRef.request({
        baseURL: this.baseURL,
        headers: {
          'Private-Token': this.gitlabToken,
        },
        url: url,
        method: 'get',
      });
      const data = request.data as Record<string, unknown>;
      const result = {
        branch: data['ref'] as string,
        fileName: data['file_name'] as string,
        filePath: data['file_path'] as string,
      };
      const message = `Existe el archivo ${filePath}, en el repositorio ${projectId}`;
      this.logger.log(message);
      // console.log('Repositorio verificado:', data);
      return { exist: true, data: result, error: undefined };
    } catch (error) {
      const handlerError = this.handlerError(error);
      const message = `Ops! Ocurrio un error. ${handlerError.message}`;
      this.logger.error(message);
      return { exist: false, data: undefined, error: handlerError };
    }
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
    try {
      const encodedProjectId = encodeURIComponent(projectId);
      const url = `projects/${encodedProjectId}/repository/commits`;

      const request = await this.httpService.axiosRef.request({
        baseURL: this.baseURL,
        headers: {
          'Private-Token': this.gitlabToken,
        },
        url: url,
        method: 'post',
        data: {
          branch,
          commit_message: commitMessage,
          actions: [commitAction],
        },
      });
      const data = request.data as Record<string, unknown>;
      const message = `${commitAction.action}: ${commitAction.file_path}`;
      const result = {
        commitId: data['id'] as string | number,
        commitMessage,
        project: projectId,
        branch,
        action: commitAction.action,
        filePath: commitAction.file_path,
      };
      // console.log('Repositorio verificado:', request.data);
      this.logger.log(message);
      return { data: result, error: undefined };
    } catch (error) {
      const handlerError = this.handlerError(error);
      const err = {
        message: 'Ops! Ocurrio un error',
        data: undefined,
        error: handlerError,
      };
      const message = `Ops! Ocurrio un error. ${handlerError.message}`;
      this.logger.error(message);
      return err;
    }
  }
  /**
   * Guarda los manifiestos de infraestructura en el repositorio de GitLab.
   * Crea un commit con los manifiestos proporcionados.
   * Si el archivo ya existe, lo actualiza; si no, lo crea.
   * @throws Error si ocurre un error al crear el commit en GitLab.
   * @throws Error si no hay manifiestos para guardar.
   * @param manifests manifiestos a guardar
   * @param repoInfo información del repositorio donde se guardarán los manifiestos
   * @returns void
   */
  async saveManifests(manifests: ManifestData[], repoInfo: RepoInfo) {
    const created: ManifestType[] = [];
    const errors: HandlerErrorResult[] = [];
    // Verificamos el repositorio una sola vez antes de procesar los manifiestos
    const verify = await this.verifyGitlab(repoInfo.projectId);
    if (!verify.exist) {
      return { created: [], errors: [verify.error] };
    }
    // Creamos un array de promesas
    const promises = manifests.map((manifest) => this.save(manifest, repoInfo));
    // Ejecutamos todas las promesas en paralelo
    const results = await Promise.all(promises);
    results.forEach((result) => {
      if (result.error) {
        errors.push(result.error);
      }
      if (result.data) {
        created.push(result.data);
      }
    });
    return { created, errors };
  }
  /**
   * Verifica el repositorio y guarda el manifiesto en el repositorio de GitLab.
   * @param manifest manifiesto a guardar
   * @param repoInfo información del repositorio donde se guardará el manifiesto
   */
  async saveManifest(
    manifest: ManifestData,
    repoInfo: RepoInfo,
  ): Promise<ManifestPayload> {
    const verify = await this.verifyGitlab(repoInfo.projectId);
    if (!verify.exist) {
      return { data: undefined, error: verify.error };
    }
    return this.save(manifest, repoInfo);
  }
  /**
   * Guarda un manifiesto en el repositorio de GitLab.
   * @param manifest manifiesto a guardar
   * @param repoInfo información del repositorio donde se guardará el manifiesto
   */
  private async save(
    manifest: ManifestData,
    repoInfo: RepoInfo,
  ): Promise<ManifestPayload> {
    const verify = await this.verifyGitlab(repoInfo.projectId);
    if (!verify.exist) {
      return { data: undefined, error: verify.error };
    }
    const find = await this.fileExists(
      repoInfo.projectId,
      repoInfo.branch,
      manifest.path,
    );
    // console.log(' VERIFICAMOS SI EXISTE', find);
    const commitAction: CommitAction = {
      action: find.exist ? 'update' : 'create',
      file_path: manifest.path,
      content: manifest.content,
    };
    const typeMsg = find.exist ? 'Actualizar' : 'Crear';
    const commitMessage = `feat: ${typeMsg} manifiesto ${manifest.path}`;
    const create = await this.createCommit(
      repoInfo.projectId,
      repoInfo.branch,
      commitMessage,
      commitAction,
    );
    // console.log(' VERIFICAMOS SI CREO EL COMMIT', create);
    if (create.error) {
      return { data: undefined, error: create.error };
    }
    return {
      data: create.data,
      error: undefined,
    };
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
      // console.log(Object.keys(axiosError.response));
      const status = axiosError.response?.status || 500;
      const data = axiosError.response.data;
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
      data: null,
    };
  }
}
