import { IsNotEmpty, IsString } from 'class-validator';
import { ManifestData } from '../models';

export class ManifestDto implements ManifestData {
  @IsNotEmpty()
  @IsString()
  path: string;

  @IsNotEmpty()
  @IsString()
  content: string;
}
