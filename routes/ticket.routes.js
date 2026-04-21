const express = require('express');
const route = express.Router();
const ticketController = require("../controllers/ticket.controller");
const authMW = require("../middlewares/authjwt");
const commentMW = require("../middlewares/verifyCommentReqBody");
const verifyTicketReqBody = require("../middlewares/verifyTicketRequestBody");
const commentController = require("../controllers/comment.controller");


route.post("/tickets", [authMW.verifyToken, verifyTicketReqBody.validateTicketReqBody],ticketController.createTicket);
route.put("/tickets/:id", [authMW.verifyToken, verifyTicketReqBody.validateTicketStatus], ticketController.updateTicket)
route.get("/tickets",[authMW.verifyToken], ticketController.getAllTicket);
route.get("/tickets/:id", [authMW.verifyToken], ticketController.findTicketBasedOnId);
route.post("/tickets/:ticketId/comments", [authMW.verifyToken, commentMW.validatCommentRequestBody],commentController.createComment);
route.get("/tickets/:ticketId/comments", [authMW.verifyToken, commentMW.validateTicketId],commentController.fetchComments);

module.exports = route;