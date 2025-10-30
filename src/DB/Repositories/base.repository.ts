import type { FilterQuery, Model, ProjectionType, QueryOptions, UpdateQuery, HydratedDocument } from "mongoose";

export abstract class BaseRepository<T> {
     
    constructor(private model:Model<T>){}

    async createnewDocument(document:Partial<T>):Promise<T>{
        return await this.model.create(document);
    }



   async findOneDocument(filters:FilterQuery<T>, projection?:ProjectionType<T>, options?:QueryOptions<T>):Promise<T | null>{
       return await this.model.findOne(filters,projection,options);
   }

   async findById(id:string, projection?:ProjectionType<T>, options?:QueryOptions<T>):Promise<T | null>{
       return await this.model.findById(id, projection, options);
   }

   async findDocuments(filters:FilterQuery<T>, projection?:ProjectionType<T>, options?:QueryOptions<T>):Promise<T[]>{
       return await this.model.find(filters, projection, options);
   }

   async updateOneDocument(filters:FilterQuery<T>, update:UpdateQuery<T>, options?:QueryOptions<T>):Promise<HydratedDocument<T> | null>{
       return await this.model.findOneAndUpdate(filters, update, { new: true, ...options });
   }

   async updateById(id:string, update:UpdateQuery<T>, options?:QueryOptions<T>):Promise<HydratedDocument<T> | null>{
       return await this.model.findByIdAndUpdate(id, update, { new: true, ...options });
   }

   async deleteOneDocument(filters:FilterQuery<T>):Promise<HydratedDocument<T> | null>{
       return await this.model.findOneAndDelete(filters);
   }

   async deleteById(id:string):Promise<HydratedDocument<T> | null>{
       return await this.model.findByIdAndDelete(id);
   }

   async deleteMany(filters:FilterQuery<T>):Promise<number>{
       const result = await this.model.deleteMany(filters);
       return result.deletedCount ?? 0;
   }

   async updateMany(filters:FilterQuery<T>, update:UpdateQuery<T>){
       return await this.model.updateMany(filters, update);
   }
}
