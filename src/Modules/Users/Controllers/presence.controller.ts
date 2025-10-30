import { Router } from "express";
import { authentication } from "../../../Middleware/authentication.middleware.ts";
import { validate } from "../../../Utils/index.ts";
import { userIdSchema, typingSchema } from "../Validators/presence.validation.ts";
import PresenceService from "../Services/presence.service.ts";

const presenceController = Router();

presenceController.post(
    "/online",
    authentication,
    validate(userIdSchema),
    PresenceService.setOnline
);

presenceController.post(
    "/offline",
    authentication,
    validate(userIdSchema),
    PresenceService.setOffline
);

presenceController.post(
    "/typing/start",
    authentication,
    validate(typingSchema),
    PresenceService.startTyping
);

presenceController.post(
    "/typing/stop",
    authentication,
    validate(typingSchema),
    PresenceService.stopTyping
);

presenceController.get(
    "/:userId",
    validate(userIdSchema, "params"),
    PresenceService.getPresence
);

export { presenceController };
