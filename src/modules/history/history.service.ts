import {
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { THREAD_CONTEXT_MESSAGE_LIMIT } from '../../common/constants/email.constants';
import { CreateHistoryDto } from './dto/create-history.dto';
import { HistoryQueryDto } from './dto/history-query.dto';
import {
  EmailHistory,
  EmailHistoryDocument,
} from './schemas/email-history.schema';
import {
  EmailThread,
  EmailThreadDocument,
} from './schemas/email-thread.schema';

export interface ThreadChatMessage {
  role: 'user' | 'assistant';
  content: string;
}

const ACTIVE = { isDeleted: { $ne: true } };

@Injectable()
export class HistoryService {
  constructor(
    @InjectModel(EmailHistory.name)
    private readonly historyModel: Model<EmailHistoryDocument>,
    @InjectModel(EmailThread.name)
    private readonly threadModel: Model<EmailThreadDocument>,
  ) {}

  async findAllThreads(userId: string, query: HistoryQueryDto) {
    const page = query.page ?? 1;
    const limit = query.limit ?? 20;
    const skip = (page - 1) * limit;
    const userObjectId = new Types.ObjectId(userId);

    const filter = { userId: userObjectId, ...ACTIVE };

    const [threads, total] = await Promise.all([
      this.threadModel
        .find(filter)
        .sort({ lastMessageAt: -1 })
        .skip(skip)
        .limit(limit)
        .exec(),
      this.threadModel.countDocuments(filter).exec(),
    ]);

    if (threads.length === 0) {
      return { items: [], total, page, limit, totalPages: Math.ceil(total / limit) };
    }

    const threadIds = threads.map((thread) => thread._id);

    const stats = await this.historyModel.aggregate<{
      _id: Types.ObjectId;
      messageCount: number;
      latestSubject: string;
      latestPreview: string;
    }>([
      {
        $match: {
          userId: userObjectId,
          threadId: { $in: threadIds },
          ...ACTIVE,
        },
      },
      { $sort: { createdAt: -1 } },
      {
        $group: {
          _id: '$threadId',
          messageCount: { $sum: 1 },
          latestSubject: { $first: '$subject' },
          latestPreview: { $first: '$generatedEmail' },
        },
      },
    ]);

    const statsMap = new Map(
      stats.map((entry) => [entry._id.toString(), entry]),
    );

    const items = threads.map((thread) => {
      const doc = thread.toJSON() as unknown as Record<string, unknown>;
      const threadStats = statsMap.get(thread._id.toString());

      return {
        threadId: thread._id.toString(),
        title: thread.title,
        messageCount: threadStats?.messageCount ?? 0,
        latestSubject: threadStats?.latestSubject ?? thread.title,
        latestPreview: threadStats?.latestPreview ?? '',
        lastMessageAt: String(doc.lastMessageAt ?? doc.createdAt),
        updatedAt: String(doc.updatedAt ?? doc.createdAt),
        createdAt: String(doc.createdAt),
      };
    });

    return {
      items,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }

  async removeThread(userId: string, threadId: string) {
    await this.assertThreadOwnership(userId, threadId);

    const now = new Date();
    await Promise.all([
      this.historyModel
        .updateMany(
          { userId: new Types.ObjectId(userId), threadId: new Types.ObjectId(threadId) },
          { isDeleted: true, deletedAt: now },
        )
        .exec(),
      this.threadModel
        .findByIdAndUpdate(threadId, { isDeleted: true, deletedAt: now })
        .exec(),
    ]);

    return { deleted: true };
  }

  async findAll(userId: string, query: HistoryQueryDto) {
    const page = query.page ?? 1;
    const limit = query.limit ?? 20;
    const skip = (page - 1) * limit;

    const filter = { userId: new Types.ObjectId(userId), ...ACTIVE };

    const [items, total] = await Promise.all([
      this.historyModel
        .find(filter)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .exec(),
      this.historyModel.countDocuments(filter).exec(),
    ]);

    return {
      items,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }

  async getThreadMessages(userId: string, threadId: string) {
    await this.assertThreadOwnership(userId, threadId);

    const entries = await this.historyModel
      .find({
        userId: new Types.ObjectId(userId),
        threadId: new Types.ObjectId(threadId),
        ...ACTIVE,
      })
      .sort({ createdAt: 1 })
      .exec();

    return entries.map((entry) => {
      const doc = entry.toJSON() as unknown as Record<string, unknown>;
      return {
        id: entry._id.toString(),
        prompt: entry.prompt,
        subject: entry.subject,
        generatedEmail: entry.generatedEmail,
        emailType: entry.emailType,
        tone: entry.tone,
        model: entry.model,
        threadId: entry.threadId?.toString(),
        createdAt: String(doc.createdAt ?? new Date().toISOString()),
      };
    });
  }

  async getThreadContextMessages(
    userId: string,
    threadId: string,
  ): Promise<ThreadChatMessage[]> {
    const entries = await this.historyModel
      .find({
        userId: new Types.ObjectId(userId),
        threadId: new Types.ObjectId(threadId),
        ...ACTIVE,
      })
      .sort({ createdAt: 1 })
      .exec();

    const messages: ThreadChatMessage[] = [];

    for (const entry of entries) {
      messages.push({ role: 'user', content: entry.prompt });
      messages.push({
        role: 'assistant',
        content: JSON.stringify({
          subject: entry.subject,
          emailBody: entry.generatedEmail,
          tone: entry.tone,
          emailType: entry.emailType,
        }),
      });
    }

    return messages.slice(-THREAD_CONTEXT_MESSAGE_LIMIT);
  }

  async create(userId: string, dto: CreateHistoryDto) {
    let threadId = dto.threadId
      ? new Types.ObjectId(dto.threadId)
      : undefined;

    const now = new Date();

    if (threadId) {
      await this.assertThreadOwnership(userId, threadId.toString());
    } else {
      const title = this.buildThreadTitle(dto.prompt);
      const thread = await this.threadModel.create({
        userId: new Types.ObjectId(userId),
        title,
        lastMessageAt: now,
        messageCount: 1,
      });
      threadId = thread._id;
    }

    const history = new this.historyModel({
      ...dto,
      userId: new Types.ObjectId(userId),
      threadId,
    });
    const saved = await history.save();
    const json = saved.toJSON() as unknown as Record<string, unknown>;

    if (dto.threadId) {
      await this.threadModel
        .findByIdAndUpdate(threadId, {
          lastMessageAt: now,
          $inc: { messageCount: 1 },
        })
        .exec();
    }

    return {
      ...json,
      threadId: threadId.toString(),
    };
  }

  async remove(userId: string, id: string) {
    const history = await this.historyModel.findOne({ _id: id, ...ACTIVE }).exec();

    if (!history) {
      throw new NotFoundException('History entry not found');
    }

    if (history.userId.toString() !== userId) {
      throw new ForbiddenException('Not authorized to delete this entry');
    }

    await this.historyModel
      .findByIdAndUpdate(id, { isDeleted: true, deletedAt: new Date() })
      .exec();

    if (history.threadId) {
      await this.threadModel
        .findByIdAndUpdate(history.threadId, { $inc: { messageCount: -1 } })
        .exec();
    }

    return { deleted: true };
  }

  private async assertThreadOwnership(userId: string, threadId: string) {
    const thread = await this.threadModel
      .findOne({
        _id: new Types.ObjectId(threadId),
        userId: new Types.ObjectId(userId),
        ...ACTIVE,
      })
      .exec();

    if (!thread) {
      throw new NotFoundException('Thread not found');
    }

    return thread;
  }

  private buildThreadTitle(prompt: string): string {
    return prompt.length > 80 ? prompt.slice(0, 77) + '...' : prompt;
  }
}
