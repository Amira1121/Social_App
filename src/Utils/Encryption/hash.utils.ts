
import {compareSync,hashSync} from "bcrypt";



// generate hash

export const generateHash=(plainText:string, saltRounds:number=parseInt(process.env.SALT_ROUNDS as string)):string=>{
    return hashSync(plainText,saltRounds);
}










// compare hash
export const comparerHash=(plainText:string, hash:string):boolean=>{
    return compareSync(plainText,hash);
}