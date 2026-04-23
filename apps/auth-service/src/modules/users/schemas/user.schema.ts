import { Prop, modelOptions } from '@typegoose/typegoose';

export enum UserRole {
  USER = 'user',
  ADMIN = 'admin',
}

@modelOptions({
  schemaOptions: {
    timestamps: true,
    collection: 'users',
  },
})
export class User {
  @Prop({ required: true, trim: true, maxlength: 120 })
  name!: string;

  @Prop({ required: true, unique: true, lowercase: true, trim: true })
  email!: string;

  @Prop({ required: true })
  passwordHash!: string;

  @Prop({ enum: UserRole, default: UserRole.USER })
  role!: UserRole;

  @Prop({ default: null })
  refreshTokenHash?: string | null;
}
