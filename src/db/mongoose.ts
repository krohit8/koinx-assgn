import mongoose from "mongoose";
import { env } from "../config/env";

export async function connectToDb(){
    await mongoose.connect(env.mongoUri)
    console.log("connected to mongodb")
}

export async function disconnectFromDb(){
    await mongoose.disconnect()
    console.log("disconnected from db")
}