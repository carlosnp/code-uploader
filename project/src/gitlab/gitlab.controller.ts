import { Body, Controller, Get, Post } from '@nestjs/common';
import { GitlabService } from './gitlab.service';

@Controller('gitlab')
export class GitlabController {
  /**
   * Controlador para interactuar con la API de GitLab.
   * Permite procesar y enviar manifiestos de infraestructura a un repositorio de GitLab.
   * @param gitlabService - Servicio para interactuar con la API de GitLab.
   */
  constructor(private readonly gitlabService: GitlabService) {}
  /**
   * Endpoint de prueba para verificar que el controlador está funcionando.
   * @returns Mensaje de saludo
   */
  @Get()
  getHello(): string {
    return 'Hello from GitLab Controller!';
  }
  /**
   * Endpoint para verificar si un proyecto existe en GitLab.
   * @param projectId id del proyecto en GitLab
   * @returns Información sobre la existencia del proyecto
   */
  @Post('verify')
  async verifyGitlab(@Body('projectId') projectId: string) {
    return this.gitlabService.verifyGitlab(projectId);
  }
  /**
   * Endpoint para procesar y enviar manifiestos a GitLab.
   * Este endpoint es un ejemplo de cómo se pueden enviar manifiestos de infraestructura a un repositorio de GitLab.
   * @returns Mensaje de éxito o error
   */
  @Post('manifests')
  async createManifests() {
    const manifests = [
      {
        path: 'test-project/manifesto-1.yaml',
        content: 'apiVersion: v1\nkind: Pod\nmetadata:\n  name: test-pod-1',
      },
      {
        path: 'test-project/manifesto-2.yaml',
        content:
          'apiVersion: v1\nkind: Service\nmetadata:\n  name: test-service-1',
      },
    ];

    const repoInfo = {
      projectId: 'imolko/charts-z7',
      branch: 'master',
    };

    try {
      await this.gitlabService.saveManifests(manifests, repoInfo);
      return { message: 'Manifiestos procesados y enviados a GitLab.' };
    } catch (error) {
      console.error('Error al procesar los manifiestos:', error);
      return { error: 'Ocurrió un error al procesar los manifiestos.' };
    }
  }
}
