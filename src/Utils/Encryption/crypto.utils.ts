import crypto from "node:crypto";






const IV_LENGTH=parseInt(process.env.IV_LENGTH as string);
const ENCRYPTION_SECRET_KEY=Buffer.from(process.env.ENCRYPTION_SECRET_KEY as string);

export const encrypt = (text:string):string=>{
    const IV=crypto.randomBytes(IV_LENGTH);
    const cipher=crypto.createCipheriv("aes-256-cbc",ENCRYPTION_SECRET_KEY,IV);
    let  encryptedText=cipher.update(text,"utf-8","hex");
    encryptedText+=cipher.final("hex");
    
    return `${IV.toString("hex")}:${encryptedText}`;
}


export const decrypt = (encryptedData:string):string=>{
    
    const [IV,encryptedText]=encryptedData.split(":");
    const binaryLikeIv=Buffer.from(IV as string,"hex");
    const decipher=crypto.createDecipheriv("aes-256-cbc",ENCRYPTION_SECRET_KEY,binaryLikeIv);
    let decryptedData=decipher.update(encryptedText as string,"hex","utf-8");
    decryptedData+=decipher.final("utf-8");
    return decryptedData;
}

