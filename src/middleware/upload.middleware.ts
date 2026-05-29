import multer from "multer";
import path from "path"
import fs from "fs"

const uploadDir = path.resolve("uploads")
fs.mkdirSync(uploadDir,{recursive:true})

const storage = multer.diskStorage({
    destination:(_req,_file,cb) => {
        cb(null,uploadDir);
    },
    filename:(_req,file,cb) => {
        const safeOriginalName = file.originalname.replace(/[^a-zA-Z0-9._-]/g, "_");
        cb(null,`${Date.now()}-${safeOriginalName}`);
    },
})

export const uploadCsv = multer({
    storage,
    fileFilter:(_req,file,cb) => {
        if(!file.originalname.toLowerCase().endsWith(".csv")){
            cb(new Error("Only CSV files are allowed"));
            return
        }
        cb(null,true)
    }
})