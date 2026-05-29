import fs from "fs"
import {parse} from "csv-parse/sync"
import type { ParsedCsvRow } from "../types/csv.types"

export function parseCsvfile(filePath:string): ParsedCsvRow[]{
    const fileContent = fs.readFileSync(filePath,"utf-8");

    const records = parse(fileContent,{
        columns: true,
        skip_empty_lines:false,
        trim:true,
        bom:true,
        relax_column_count:true
    }) as Record<string,string>[];

    return records.map((row,index) => ({
        rowNumber:index+2,
        raw:row,
    }))
}
