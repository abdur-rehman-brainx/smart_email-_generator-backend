import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Types } from 'mongoose';
import {
  AiModel,
  EmailType,
  Tone,
} from '../../../common/constants/email.constants';

export type EmailHistoryDocument = HydratedDocument<EmailHistory>;

@Schema({ timestamps: true, collection: 'email_messages' })
export class EmailHistory {
  @Prop({ type: Types.ObjectId, ref: 'User', required: true, index: true })
  userId: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'EmailThread', index: true })
  threadId?: Types.ObjectId;

  @Prop({ required: true, maxlength: 5000 })
  prompt: string;

  @Prop({ required: true, enum: EmailType })
  emailType: EmailType;

  @Prop({ required: true, enum: Tone })
  tone: Tone;

  @Prop({ required: true, maxlength: 300 })
  subject: string;

  @Prop({ required: true, maxlength: 10000 })
  generatedEmail: string;

  @Prop({ required: true, enum: AiModel })
  model: string;

  @Prop()
  promptTokens?: number;

  @Prop()
  completionTokens?: number;

  @Prop({ type: Boolean, default: false, index: true })
  isDeleted: boolean;

  @Prop({ type: Date })
  deletedAt?: Date;
}

export const EmailHistorySchema = SchemaFactory.createForClass(EmailHistory);
EmailHistorySchema.index({ userId: 1, isDeleted: 1, createdAt: -1 });
EmailHistorySchema.index({ threadId: 1, isDeleted: 1, createdAt: 1 });

EmailHistorySchema.set('toJSON', {
  virtuals: true,
  transform: (_doc, ret) => {
    const obj = ret as unknown as Record<string, unknown>;
    obj.id = obj._id;
    delete obj._id;
    delete obj.__v;
    return obj;
  },
});
