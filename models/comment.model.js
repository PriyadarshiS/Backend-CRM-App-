const mongoose = require('mongoose');

const commentSchema = new mongoose.Schema({
    content : {
        type : String,
        required : true
    },
    ticketId : {
        type : mongoose.SchemaTypes.ObjectId,
        reference : "Ticket",
        required : true
    },
    commenterId : {
        type : String,
        required : true
    }

},{timestamps : true});

module.exports = mongoose.model("Comment", commentSchema);