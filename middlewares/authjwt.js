const jwt = require("jsonwebtoken");
const config = require("../configs/auth.config");
const User = require("../models/user.model");
const constants = require("../utils/constants");

const verifyToken = (req, res, next) => {
    const token = req.headers["x-access-token"];

    if(!token) {
        return res.status(403).send({
            message : "No Access Token Passed !"
        });
    }


    // verification of the jwt token
    jwt.verify(token, config.secret, (err, decoded) => {
        if(err){
            return res.status(401).send({
                message : "Unauthorized!"
            });
        }
        req.userId = decoded.id;
        next();
    });
}


const isAdmin = async (req, res, next) => {
    // Find the userType from the user Id
    const user = await User.findOne({userId : req.userId});

    if(user && user.userType == constants.userTypes.admin){
        next();
    }else{
        res.status(403).send({
            message : "Only ADMIN is allowed access to this API"
        });
    }
    
}




module.exports = {
    verifyToken : verifyToken,
    isAdmin : isAdmin
}