import { Router } from "express";
import AuthService from "../Services/auth.service.ts";
import { validate } from "../../../Utils/index.ts";
import { signInSchema, signUpSchema } from "../Validators/auth.validation.ts";
import { twoFactorLoginConfirmSchema } from "../Validators/profile.validation.ts";
const authController = Router();


// sign up
authController.post("/signup", validate(signUpSchema), AuthService.signUp);



// sign in
authController.post("/signin", validate(signInSchema), AuthService.signIn);


authController.post("/signin/confirm", validate(twoFactorLoginConfirmSchema), AuthService.confirmTwoFactorLogin);


// confirm email




// forgot password




// reset password




// Authentication with Gmail




// Resend


export {authController}
