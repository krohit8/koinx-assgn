import { Schema, model } from "mongoose";

const transactionSchema = new Schema({
    importId: {
        type: String, required: true
    },
    source: {
        type: String, enum: ["USER", "EXCHANGE"], required: true
    },
    rowNumber: {
        type: Number, required: true
    },
    raw: {
        type: Schema.Types.Mixed, required: true
    },

    transactionId: {
        type: String
    },
    timestamp: { type: Date },
    type: { type: String },
    asset: { type: String },
    quantity: { type: String },
    status: { type: String, enum: ["VALID", "INVALID"], required: true },
    issues: { type: [String], default: [] },
}, {
    timestamps: true
}
)
export const TransactionalModel = model('transaction', transactionSchema)