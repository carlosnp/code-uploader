import { HttpService } from '@nestjs/axios';
import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { AxiosError } from 'axios';
import {
  CommitAction,
  HandlerErrorResult,
  ManifestData,
  Payload,
  RepoInfo,
} from './models';

@Injectable()
export class GitlabService {
  private readonly gitlabHost: string;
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
    const host = this.configService.get<string>('GITLAB_HOST');
    if (!token) {
      throw new Error('El token de acceso de GitLab no está configurado.');
    }
    this.gitlabToken = token;
    this.gitlabHost = host || 'https://gitlab.com';
    this.httpService.axiosRef.defaults.baseURL = `${host}/api/v4/`;
    this.httpService.axiosRef.defaults.headers.common['Private-Token'] = token;
  }
  /**
   * Verifica si un proyecto existe en GitLab.
   * @param projectId id del proyecto en GitLab
   * @returns booleano indicando si el proyecto existe o no
   * @throws Error si ocurre un error al verificar el proyecto.
   */
  async verifyGitlab(projectId: string): Promise<Payload> {
    const encodedProjectId = encodeURIComponent(projectId);
    const url = `projects/${encodedProjectId}`;
    try {
      const request = await this.httpService.axiosRef.request({
        baseURL: this.baseURL,
        headers: {
          'Private-Token': this.gitlabToken,
        },
        url: url,
        method: 'get',
      });
      const data = request.data as Record<string, unknown>;
      console.log('Repositorio verificado:', data);
      const result = {
        exist: true,
        message: 'Si existe el repositorio',
        data: {
          projectId: projectId,
          url: url,
        },
        error: undefined,
      };
      return result;
    } catch (error) {
      const handlerError = this.handlerError(error);
      const err = {
        message: 'Ops! Ocurrio un error',
        exist: false,
        data: undefined,
        error: handlerError,
      };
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
  ): Promise<Payload> {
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
      console.log('Repositorio verificado:', data);
      return { exist: true, data: data, error: undefined };
    } catch (error) {
      const handlerError = this.handlerError(error);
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
  ): Promise<Payload> {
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
      // console.log('Repositorio verificado:', request.data);
      return { message, data, error: undefined };
    } catch (error) {
      const handlerError = this.handlerError(error);
      const err = {
        message: 'Ops! Ocurrio un error',
        data: undefined,
        error: handlerError,
      };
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
    const verify = await this.verifyGitlab(repoInfo.projectId);
    if (!verify.exist) {
      return { data: null, error: verify.error };
    }
    for (const manifest of manifests) {
      const result = await this.save(manifest, repoInfo);
      if (result.error) {
        console.error('Error al guardar el manifiesto:', result.error);
      } else {
        console.log('Manifiesto guardado exitosamente:', result.data);
      }
    }
  }
  /**
   * Verifica el repositorio y guarda el manifiesto en el repositorio de GitLab.
   * @param manifest manifiesto a guardar
   * @param repoInfo información del repositorio donde se guardará el manifiesto
   */
  async saveManifest(
    manifest: ManifestData,
    repoInfo: RepoInfo,
  ): Promise<Payload> {
    const verify = await this.verifyGitlab(repoInfo.projectId);
    if (!verify.exist) {
      return { data: verify.data, error: verify.error };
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
  ): Promise<Payload> {
    const verify = await this.verifyGitlab(repoInfo.projectId);
    if (!verify.exist) {
      return { data: undefined, error: verify.error };
    }
    const find = await this.fileExists(
      repoInfo.projectId,
      repoInfo.branch,
      manifest.path,
    );
    console.log(' VERIFICAMOS SI EXISTE', find);
    const commitAction: CommitAction = {
      action: find.exist ? 'update' : 'create',
      file_path: manifest.path,
      content: manifest.content,
    };
    const commitMessage = 'feat: Sincronizar manifiestos';
    const create = await this.createCommit(
      repoInfo.projectId,
      repoInfo.branch,
      commitMessage,
      commitAction,
    );
    console.log(' VERIFICAMOS SI CREO EL COMMIT', create);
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
