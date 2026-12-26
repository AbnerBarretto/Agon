import { Controller, Get } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('Health')
@Controller('health')
export class HealthController {
  @Get()
  @ApiOperation({ summary: 'Verifica se a API está operacional' })
  @ApiOkResponse({
    description: 'Serviço ativo e respondendo normalmente.',
    schema: {
      example: {
        status: 'ok',
        service: 'agon-backend',
        timestamp: '2026-12-25T21:00:00.000Z'
      }
    }
  })
  check() {
    return {
      status: 'ok',
      service: 'agon-backend',
      timestamp: new Date().toISOString()
    };
  }
}
