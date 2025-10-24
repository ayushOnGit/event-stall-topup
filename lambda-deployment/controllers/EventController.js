// controllers/EventController.js
const AWS = require('aws-sdk');
const { successResponse, errorResponse } = require('../utils/response');

const dynamodb = new AWS.DynamoDB.DocumentClient({
  region: process.env.AWS_REGION || 'ap-south-1'
});

const EVENTS_TABLE = 'events';
const USER_EVENTS_TABLE = 'user-events';

class EventController {
  // Create a new event
  async createEvent(event) {
    try {
      console.log('=== CREATE EVENT START ===');
      console.log('Event object:', JSON.stringify(event, null, 2));
      
      let requestBody;
      if (typeof event.body === 'string') {
        requestBody = JSON.parse(event.body);
      } else {
        requestBody = event.body;
      }
      
      console.log('Request body parsed:', requestBody);
      const { eventName, description, startDate, endDate } = requestBody;
      
      // Validate required fields
      if (!eventName || eventName.trim().length === 0) {
        return errorResponse('Event name is required', 400);
      }
      
      // Generate unique eventId
      const eventId = this.generateEventId(eventName);
      console.log('Generated eventId:', eventId);
      
      // Create event record
      const eventItem = {
        eventId: eventId,
        eventName: eventName.trim(),
        description: description || '',
        startDate: startDate || null,
        endDate: endDate || null,
        createdAt: new Date().toISOString(),
        isActive: true,
        totalUsers: 0,
        totalTransactions: 0,
        totalRevenue: 0
      };
      
      console.log('Event item to save:', eventItem);
      console.log('DynamoDB Table:', EVENTS_TABLE);
      
      // Save event to DynamoDB
      await dynamodb.put({
        TableName: EVENTS_TABLE,
        Item: eventItem
      }).promise();
      
      console.log('Event saved successfully');
      
      return successResponse({
        message: 'Event created successfully',
        event: {
          eventId: eventId,
          eventName: eventName.trim(),
          description: description || '',
          startDate: startDate || null,
          endDate: endDate || null,
          createdAt: eventItem.createdAt
        }
      });
      
    } catch (error) {
      console.error('=== CREATE EVENT ERROR ===');
      console.error('Error object:', error);
      console.error('Error message:', error.message);
      console.error('Error stack:', error.stack);
      console.error('Error code:', error.code);
      return errorResponse('Failed to create event: ' + error.message, 500);
    }
  }
  
  // Generate unique eventId from event name
  generateEventId(eventName) {
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
    const cleanName = eventName.toLowerCase().replace(/[^a-z0-9]/g, '-');
    return `${cleanName}-${timestamp}`;
  }
  
  // Get all events
  async getAllEvents(event) {
    try {
      const result = await dynamodb.scan({
        TableName: EVENTS_TABLE
      }).promise();
      
      return successResponse({
        events: result.Items || []
      });
      
    } catch (error) {
      console.error('Get events error:', error);
      return errorResponse('Failed to fetch events', 500);
    }
  }
  
  // Get event by ID
  async getEventById(event) {
    try {
      const eventId = event.pathParameters?.eventId;
      
      if (!eventId) {
        return errorResponse('Event ID is required', 400);
      }
      
      const result = await dynamodb.get({
        TableName: EVENTS_TABLE,
        Key: { eventId: eventId }
      }).promise();
      
      if (!result.Item) {
        return errorResponse('Event not found', 404);
      }
      
      return successResponse({
        event: result.Item
      });
      
    } catch (error) {
      console.error('Get event error:', error);
      return errorResponse('Failed to fetch event', 500);
    }
  }
}

module.exports = EventController;
