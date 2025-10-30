import mongoose, { Schema } from "mongoose";
import { RoleEnum, GenderEnum, ProviderEnum, OTPTypeEnum } from "../../Common/Enums/user.enum.ts";
import type { IUser } from "../../Common/Interface/user.interface.ts";


const objectId = Schema.Types.ObjectId;

const otpSchema = new Schema({
    value: {
        type: String,
        required: true,
    },
    expiresAt: {
        type: Date,
        required: true,
        default: () => new Date(Date.now() + 60 * 60 * 1000),
    },
    otpType: {
        type: String,
        enum: Object.values(OTPTypeEnum),
        required: true,
    },
}, { _id: false });

const userSchema = new mongoose.Schema<IUser>({
    firstName: {
        type: String,
        required: true,
        minlength: [4, "First name must be at least 4 characters long"],
    },
    lastName: {
        type: String,
        required: true,
        minlength: [4, "Last name must be at least 4 characters long"],
    },
    email: {
        type: String,
        required: true,
        index:{
            unique: true,
            name:"idx_email_unique"
        },
    },
    password: {
        type: String,
        required: true,
    },
    role:{
        type:String,
        enum:RoleEnum,
        default:RoleEnum.USER
    },
    gender:{
        type:String,
        enum:GenderEnum,
        default:GenderEnum.MALE
    },
    DOB:Date,
    profilePicture:String,
    coverPicture:String,
    provider:{
        type:String,
        enum:ProviderEnum,
        default:ProviderEnum.LOCAL
    },
    googleId:String,
    isVerified:{
        type:Boolean,
        default:false
    },
    phoneNumber:String,
    tags: {
        type: [String],
        default: [],
    },
    blockedUsers: {
        type: [objectId],
        ref: "User",
        default: [],
    },
    friends: {
        type: [objectId],
        ref: "User",
        default: [],
    },
    friendRequests: {
        type: [objectId],
        ref: "User",
        default: [],
    },
    sentFriendRequests: {
        type: [objectId],
        ref: "User",
        default: [],
    },
    isTwoFactorEnabled: {
        type: Boolean,
        default: false,
    },
    twoFactorVerifiedAt: {
        type: Date,
    },
    online: {
        type: Boolean,
        default: false,
    },
    lastSeen: {
        type: Date,
    },
    typingTo: {
        type: objectId,
        ref: "User",
    },
    statusMessage: String,
    OTPS: {
        type: [otpSchema],
        default: [],
    },
}, { timestamps: true });

const UserModel = mongoose.model<IUser>("User", userSchema);
export  {UserModel};
