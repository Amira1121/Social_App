import * as zod from "zod";
const { z } = zod;
import { GenderEnum, RoleEnum } from "../../../Common/index.ts";

export const signUpSchema = z.object({
    firstName: z.string().min(2, "First name must be at least 2 characters"),
    lastName: z.string().min(2, "Last name must be at least 2 characters"),
    email: z.string().email("Invalid email address"),
    password: z.string().min(8, "Password must be at least 8 characters"),
    role: z.enum([RoleEnum.USER, RoleEnum.ADMIN]).optional(),
    gender: z.enum([GenderEnum.MALE, GenderEnum.FEMALE, GenderEnum.OTHER]),
    DOB: z
        .string()
        .refine((value) => !value || !Number.isNaN(Date.parse(value)), "DOB must be a valid date")
        .optional(),
    phoneNumber: z.string().min(7, "Phone number must contain at least 7 digits").optional(),
});

export const signInSchema = z.object({
    email: z.string().email("Invalid email address"),
    password: z.string().min(8, "Password must be at least 8 characters"),
});
