import { Router } from "express";
import ProfileService from "../Services/profile.service.ts";
import { authentication } from "../../../Middleware/authentication.middleware.ts";
import { validate } from "../../../Utils/index.ts";
import {
    updatePasswordSchema,
    updateBasicInfoSchema,
    updateEmailSchema,
    targetUserSchema,
    sendEmailByTagsSchema,
    twoFactorConfirmSchema,
} from "../Validators/profile.validation.ts";

const profileController = Router();

profileController.patch(
    "/password",
    authentication,
    validate(updatePasswordSchema),
    ProfileService.updatePassword
);

profileController.patch(
    "/basic-info",
    authentication,
    validate(updateBasicInfoSchema),
    ProfileService.updateBasicInfo
);

profileController.patch(
    "/email",
    authentication,
    validate(updateEmailSchema),
    ProfileService.updateEmail
);

profileController.post(
    "/block",
    authentication,
    validate(targetUserSchema),
    ProfileService.blockUser
);

profileController.post(
    "/unblock",
    authentication,
    validate(targetUserSchema),
    ProfileService.unBlockUser
);

profileController.post(
    "/friend-requests/delete",
    authentication,
    validate(targetUserSchema),
    ProfileService.deleteFriendRequest
);

profileController.post(
    "/unfriend",
    authentication,
    validate(targetUserSchema),
    ProfileService.unFriend
);

profileController.post(
    "/emails/tags",
    authentication,
    validate(sendEmailByTagsSchema),
    ProfileService.sendEmailByTags
);

profileController.post(
    "/two-factor/enable",
    authentication,
    ProfileService.enableTwoFactor
);

profileController.post(
    "/two-factor/confirm",
    authentication,
    validate(twoFactorConfirmSchema),
    ProfileService.confirmTwoFactor
);

export { profileController };
