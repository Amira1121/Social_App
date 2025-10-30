import { RoleEnum, GenderEnum, ProviderEnum, OTPTypeEnum } from "../Enums/user.enum.ts";
import type { Types } from "mongoose";

interface IOTP{
    value:string;
    expiresAt:Date;
    otpType:OTPTypeEnum;
}

interface IUser {
    firstName: string;
    lastName: string;
    email: string;
    password: string;
    role: RoleEnum;
    gender: GenderEnum;
    DOB?: Date;
    profilePicture?: string;
    coverPicture?: string;
    provider: ProviderEnum;
    googleId?: string;
    isVerified?: boolean;
    phoneNumber?: string;
    OTPS?:IOTP[];
    tags?: string[];
    blockedUsers?: Array<string | Types.ObjectId>;
    friends?: Array<string | Types.ObjectId>;
    friendRequests?: Array<string | Types.ObjectId>;
    sentFriendRequests?: Array<string | Types.ObjectId>;
    isTwoFactorEnabled?: boolean;
    twoFactorVerifiedAt?: Date | null;
    online?: boolean;
    lastSeen?: Date | null;
    typingTo?: string | Types.ObjectId | null;
    statusMessage?: string;
    twoFactorPending?: boolean;
}



interface IEmailArgument {
    to:string;
    cc?:string;
    subject:string;
    content:string;
    attachments?:[];
}


export type {IUser,IEmailArgument,IOTP};
