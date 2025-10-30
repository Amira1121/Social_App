enum RoleEnum{
    USER = "user",
    ADMIN = "admin"
}

enum GenderEnum{
    MALE = "male",
    FEMALE = "female",
    OTHER = "other"
}

enum ProviderEnum{
    GOOGLE = "google",
    LOCAL = "local"
}

enum OTPTypeEnum{
    CONFIRMATION = "confirmation",
    RESET_PASSWORD = "reset_password",
    TWO_FACTOR_ENABLE = "two_factor_enable",
    TWO_FACTOR_LOGIN = "two_factor_login"
}


export {RoleEnum,GenderEnum,ProviderEnum,OTPTypeEnum};
