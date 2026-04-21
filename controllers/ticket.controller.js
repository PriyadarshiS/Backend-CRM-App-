const User = require("../models/user.model");
const constants = require("../utils/constants");
const Ticket = require("../models/ticket.model");

const {randomUUID : uuidv4} = require('crypto');
const {createRedis} = require("../utils/redisClient");
const redisClient = createRedis();

const dotenv = require("dotenv");
dotenv.config();

const QUEUE_KEY = process.env.QUEUE_KEY || 'queue:notifications';

/**
 * Define the controller to create a new ticket.
 * 
 * As soon as a ticket is created , it should be auto assigned to an Engineer 
 * if available
 */

const sendMessageToRedis = async (req, engineer, ticket) =>{
    // We need to send the ticket message to the Redis Queue

            /**
             * 1. Locator or the endpoint for fetching the new ticket
             * 2. Need to sent the list of email ids : a. User b. assigned Engineer
             */

            const emailList = [];

            try{
                // We are trying ro get the user obj
                const user = await User.findOne({userId : req.userId});
                emailList.push(user.email);
            }catch(err){
                console.log("Error while fetching the user object , ", err.message);
            }

            if(engineer){
                emailList.push(engineer.email);
            }

            /**
             * Create the message that needs to ne sent to the Redis queue
             */
            const ticketLink = process.env.BASE_URL ||'127.0.0.1:7777/'
            const message = {
                emailList : emailList,
                ticketLink : ticketLink + "/crm/api/v1/tickets" + ticket._id
            }

            try{

                await enqueue(message);
                console.log("Message passed to Redis");

            }catch(err){
                console.log("Error while passing the message to Redis", err.message);
            }

}
exports.createTicket = async (req, res) => {

    // Read the ticket req body
    const ticketObj = {
        title : req.body.title,
        ticketPriority : req.body.ticketPriority,
        description : req.body.description,
        status : req.body.status, 
        reporter : req.userId  // This userId will be at the MW layer . during auth
    }

    // Create the ticket - Auto assign to the Engg if available

    // I need to find an Engineer which is in Approved state

    const engineer = await User.findOne({
        userType : constants.userTypes.engineer,
        userStatus : constants.userStatuses.approved
    });
    if(engineer){
        ticketObj.assignee = engineer.userId;
    }

    try{
        const ticket = await Ticket.create(ticketObj);
        if(ticket){
            await sendMessageToRedis(req, engineer, ticket);
            return res.status(201).send(ticket);
        }return

    }catch(err){
        console.log("Error while creating the ticket ", err);
        return res.status(500).send({
            message : "Some Internal Server Error"
        })
    }

}

/**
 * Controller for updating the tickets --->> Who can update the ticket ? Admin / Reporter / Assignee ( Engg )
 */
exports.updateTicket = async (req, res) => {
    const ticket = await Ticket.findOne({_id : req.params.id});

    // Which user is making the call 
    const callingUserDetails = await User.findOne({
        userId : req.userId
    });

    // I want to check if the right user is trying to update the ticket
    /**
     * Calling user is the filer of the ticket
     * Enginner
     * Admin
     */
    //console.log(ticket);

    if (ticket.reporter == req.userId || callingUserDetails.userType == constants.userTypes.engineer 
    || callingUserDetails.userType == constants.userTypes.admin
     ){
        ticket.title = req.body.title != undefined ? req.body.title : ticket.title,
        ticket.description = req.body.description != undefined ? req.body.description : ticket.description
        ticket.ticketPriority = req.body.ticketPriority != undefined ? req.body.ticketPriority : ticket.ticketPriority ,
        ticket.status = req.body.status != undefined ? req.body.status : ticket.status ,
        ticket.assignee = req.body.assignee != undefined ? req.body.assignee : ticket.assignee

        const updatedTicket = await ticket.save();

        /**I need to send the message to both the user and the engineer */
        try{
            const eng_obj = await User.findOne({userId : updatedTicket.assignee});
             await sendMessageToRedis(req, eng_obj, updatedTicket);
        }catch(err){
            console.log("Error while fetching the engineer obj ", err.message);
        }
       
        return res.status(200).send(updatedTicket);


     }else{
        return res.status(400).send({
            message : "Ticket can only be updated by owner or engineer or admin"
        })
     }
}

/**
 * Fetching all the tickets :
 * 1. Customers - he/she should fech only his own list of tickets
 * 2. Engineer - he/she should get all the tickets assigned to them and created by them
 * 3. Admin - he/she shold get all the tickets irrespective
 */

exports.getAllTicket = async (req, res) => {

    const queryObj = {};
    /**
     * Fetch the user obj which is making the request
     */
    const savedUser = await User.findOne({
        userId : req.userId
    });
    if (savedUser.userType == constants.userTypes.customer){
        // We should only retrun the tickets filed by this customer
        queryObj.reporter = savedUser.userId;
    }else if(savedUser.userType == constants.userTypes.engineer){
        // Get the tickets assigned to an Engineer
        queryObj.assignee = savedUser.userId;
    }else{
        // Get all the tickets
    }

    const tickets = await Ticket.find(queryObj);

    return res.status(200).send(tickets);
}

/**
 * Fetch the ticket based on ticketId
 */

exports.findTicketBasedOnId = async (req, res) => {

    
    const ticket = await Ticket.findOne({
        _id : req.params.id
    });

    const savedUser = await User.findOne({
        userId : req.userId
    });

    if (savedUser.userType == constants.userTypes.admin 
        || ticket.reporter == req.userId || ticket.assignee  == req.userId){
        return res.status(200).send(ticket);
    } else{
        return res.status(400).send({
            message : "Can't return the ticket details as you are not authorized"
        })
    }
   
}

const enqueue = async (payload) => {
    const msg = JSON.stringify({
        id : uuidv4(),
        ts : new Date().toISOString(),
        ...payload
    });
    const len = await redisClient.rpush(QUEUE_KEY, msg);
    console.log(`[Producer] enqueued -> ${msg} queue length : ${len}`);   
}
