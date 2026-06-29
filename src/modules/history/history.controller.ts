import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
} from '@nestjs/swagger';
import {
  CurrentUser,
} from '../../common/decorators/current-user.decorator';
import type { JwtPayload } from '../../common/decorators/current-user.decorator';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CreateHistoryDto } from './dto/create-history.dto';
import { HistoryQueryDto } from './dto/history-query.dto';
import { HistoryService } from './history.service';

@ApiTags('History')
@ApiBearerAuth()
@Controller('history')
@UseGuards(JwtAuthGuard)
export class HistoryController {
  constructor(private readonly historyService: HistoryService) {}

  @Get()
  @ApiOperation({ summary: 'List all email history for the current user' })
  @ApiResponse({ status: 200, description: 'Paginated list of email records' })
  findAll(
    @CurrentUser() user: JwtPayload,
    @Query() query: HistoryQueryDto,
  ) {
    return this.historyService.findAll(user.sub, query);
  }

  @Get('threads')
  @ApiOperation({ summary: 'List all conversation threads' })
  @ApiResponse({ status: 200, description: 'Paginated list of threads with stats' })
  findAllThreads(
    @CurrentUser() user: JwtPayload,
    @Query() query: HistoryQueryDto,
  ) {
    return this.historyService.findAllThreads(user.sub, query);
  }

  @Get('threads/:threadId/messages')
  @ApiOperation({ summary: 'Get all messages in a thread' })
  @ApiResponse({ status: 200, description: 'Ordered list of thread messages' })
  @ApiResponse({ status: 404, description: 'Thread not found' })
  getThreadMessages(
    @CurrentUser() user: JwtPayload,
    @Param('threadId') threadId: string,
  ) {
    return this.historyService.getThreadMessages(user.sub, threadId);
  }

  @Post()
  @ApiOperation({ summary: 'Save a generated email to history' })
  @ApiResponse({ status: 201, description: 'Email saved successfully' })
  create(
    @CurrentUser() user: JwtPayload,
    @Body() dto: CreateHistoryDto,
  ) {
    return this.historyService.create(user.sub, dto);
  }

  @Delete('threads/:threadId')
  @ApiOperation({ summary: 'Soft-delete an entire conversation thread' })
  @ApiResponse({ status: 200, description: 'Thread deleted' })
  @ApiResponse({ status: 404, description: 'Thread not found' })
  removeThread(
    @CurrentUser() user: JwtPayload,
    @Param('threadId') threadId: string,
  ) {
    return this.historyService.removeThread(user.sub, threadId);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Soft-delete a single email record' })
  @ApiResponse({ status: 200, description: 'Record deleted' })
  @ApiResponse({ status: 404, description: 'Record not found' })
  remove(@CurrentUser() user: JwtPayload, @Param('id') id: string) {
    return this.historyService.remove(user.sub, id);
  }
}
