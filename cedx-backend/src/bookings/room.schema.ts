import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';

@Schema({ collection: 'rooms', timestamps: true })
export class Room {
  @Prop({ required: true, trim: true })
  name!: string;

  @Prop({ default: true })
  isActive!: boolean;
}

export const RoomSchema = SchemaFactory.createForClass(Room);
RoomSchema.index({ name: 1 });
