import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';

@Schema({ collection: 'students', timestamps: true })
export class Student {
  @Prop({ required: true, unique: true, trim: true })
  studentID!: string;

  @Prop({ required: true, trim: true })
  name!: string;

  @Prop({ required: true, unique: true, lowercase: true, trim: true })
  email!: string;

  @Prop({ required: true, unique: true, trim: true })
  username!: string;

  @Prop({ required: true, select: false })
  passwordHash!: string;

  @Prop({ default: true })
  isActive!: boolean;

  createdAt!: Date;
  updatedAt!: Date;
}

export const StudentSchema = SchemaFactory.createForClass(Student);
