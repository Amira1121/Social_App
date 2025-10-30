import mongoose from "mongoose";




export async function dbConnection() {
    try {
        await mongoose.connect(process.env.DB_URL_LOCAL as string);
        console.log("DB connection success");
        
    } catch (error) {
        console.log("DB connection error", error);
    }
        
}