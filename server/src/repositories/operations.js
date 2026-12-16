import { ObjectId } from "mongodb";
import { AppError } from "../utils/errors.js";
import { invalid } from "../utils/validate.js";

export function id(value) {
  if (typeof value !== "string" || !ObjectId.isValid(value)) invalid({ id: "Invalid identifier." });
  return new ObjectId(value);
}
export function found(record) {
  if (!record) throw new AppError(404,"NOT_FOUND","Record not found.");
  return record;
}
export function conflict(code = "VERSION_CONFLICT") {
  throw new AppError(409,code,"Record changed or action unavailable. Reload and review.");
}
export function scoped(db, collection, userId) {
  const records = db.collection(collection);
  return {
    one: filter => records.findOne({ ...filter,userId }),
    async add(data) {
      const record = { ...data,userId,createdAt:new Date(),updatedAt:new Date() };
      await records.insertOne(record);
      return record;
    },
    update: (filter,data,versioned=false) => records.findOneAndUpdate({ ...filter,userId },
      { $set:{ ...data,updatedAt:new Date() }, ...(versioned && { $inc:{version:1} }) },{returnDocument:"after"}),
    remove: filter => records.deleteOne({ ...filter,userId }),
    async list(filter,sort,page,limit,projection={}) {
      const query = {...filter,userId};
      const total = await records.countDocuments(query);
      const data = await records.find(query,{projection}).sort({...sort,_id:1}).skip((page-1)*limit).limit(limit).toArray();
      return { data,meta:{page,limit,total} };
    }
  };
}
