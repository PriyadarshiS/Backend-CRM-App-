const Comment = require("../models/comment.model");

/**
 * Controller to create a comment
 */
exports.createComment = async (req, res) => {

    const commentObj = {
        content : req.body.content,
        ticketId : req.params.ticketId,
        commenterId : req.userId
    };
    try{
        // Create a comment 
        const comment = await Comment.create(commentObj);
        return res.status(201).send(comment);

        
    }catch(err){
        console.log("Some error happended while creating a comment ", err);
        res.status(500).send({
            message : "Some internal server error"
        });
    }


}

/**
 * Get the comments for the given ticket
 */
exports.fetchComments = async (req,res) => {
    try{
        const comments = await Comment.find({ticketId : req.params.ticketId});
        res.status(200).send(comments);
    }catch(err){
        console.log("Some internal error happened, while fetching the comments ", err);
        res.status(500).send({
            message : "Some internal server error !"
        })
    }
}