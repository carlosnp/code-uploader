import { HttpService } from '@nestjs/axios';
import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { AxiosError } from 'axios';
import { ManifestData, RepoInfo } from './models';

@Injectable()
export class GitlabService {
  private readonly gitlabHost: string;
  private readonly gitlabToken: string;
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
    console.log(token, host);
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
  async verifyGitlab(projectId: string) {
    const encodedProjectId = encodeURIComponent(projectId);
    const url = `projects/${encodedProjectId}`;
    const baseURL = `${this.gitlabHost}/api/v4/`;
    try {
      await this.httpService.axiosRef.request({
        baseURL: baseURL,
        headers: {
          'Private-Token': this.gitlabToken,
        },
        url: url,
        method: 'get',
      });
      return {
        message: 'Si existe el repositorio',
        exist: true,
        projectId: projectId,
        url: url,
      };
    } catch (error) {
      const handlerError = this.handlerError(error);
      if ((error as AxiosError).response?.status === 404) {
        return {
          message: 'Ops! Ocurrio un error',
          exist: false,
          projectId: projectId,
          url: url,
          error: handlerError,
        };
      }
      throw error;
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
  private async fileExists(
    projectId: string,
    branch: string,
    filePath: string,
  ): Promise<boolean> {
    try {
      const encodedPath = encodeURIComponent(filePath);
      await this.httpService.axiosRef.get(
        `projects/${projectId}/repository/files/${encodedPath}?ref=${branch}`,
      );
      return true;
    } catch (error) {
      if ((error as AxiosError).response?.status === 404) {
        return false;
      }
      throw error;
    }
  }
  /**
   * Crea un commit en el repositorio de GitLab.
   * @param projectId id del proyecto en GitLab
   * @param branch rama del proyecto en GitLab
   * @param commitMessage mensaje del commit
   * @param commitActions acciones a realizar en el commit (crear/actualizar archivos)
   * @throws Error si ocurre un error al crear el commit en GitLab.
   */
  private async createCommit(
    projectId: string,
    branch: string,
    commitMessage: string,
    commitActions: any[],
  ): Promise<void> {
    try {
      await this.httpService.axiosRef.post(
        `projects/${projectId}/repository/commits`,
        {
          branch: branch,
          commit_message: commitMessage,
          actions: commitActions,
        },
      );
      console.log(
        '✅ Manifiestos guardados/actualizados exitosamente en GitLab.',
      );
    } catch (error) {
      console.error(
        '❌ Error al crear el commit en GitLab:',
        (error as AxiosError).response?.data,
      );
      throw new Error('No se pudo guardar los manifiestos en el repositorio.');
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
  async saveManifests(
    manifests: ManifestData[],
    repoInfo: RepoInfo,
  ): Promise<void> {
    const commitActions: Array<{
      action: 'create' | 'update';
      file_path: string;
      content: string;
    }> = [];

    for (const manifest of manifests) {
      const exists = await this.fileExists(
        repoInfo.projectId,
        repoInfo.branch,
        manifest.path,
      );

      commitActions.push({
        action: exists ? 'update' : 'create',
        file_path: manifest.path,
        content: manifest.content,
      });
    }

    if (commitActions.length > 0) {
      const commitMessage = 'feat: Sincronizar manifiestos de infraestructura';
      await this.createCommit(
        repoInfo.projectId,
        repoInfo.branch,
        commitMessage,
        commitActions,
      );
    } else {
      console.log('🔍 No hay manifiestos para guardar.');
    }
  }
  /**
   * Maneja los errores de las peticiones a la API de GitLab.
   * Extrae información relevante del error para facilitar el diagnóstico.
   * @param error error lanzado por Axios
   * @returns objeto con información del error
   */
  handlerError(error: any) {
    const axiosError = error as AxiosError;
    const code =
      typeof error === 'object' && error !== null && 'code' in error
        ? (error as { code?: string }).code
        : undefined;
    const message =
      typeof error === 'object' && error !== null && 'message' in error
        ? (error as { message?: string }).message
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
