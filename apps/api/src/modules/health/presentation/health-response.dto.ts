import type { HealthResponse } from '@kashy/shared';
import { ApiProperty } from '@nestjs/swagger';

export class HealthResponseDto implements HealthResponse {
  @ApiProperty({ enum: ['ok'], example: 'ok' })
  status!: HealthResponse['status'];
}
