const AWS = require('aws-sdk');
const { successResponse, errorResponse } = require('../utils/response');

const dynamodb = new AWS.DynamoDB.DocumentClient({
  region: process.env.AWS_REGION || 'ap-south-1'
});

const TOPUP_TABLE_NAME = process.env.DYNAMODB_TOPUP_TABLE_NAME || 'hive-flutter-sync-topups';
const TRANSACTIONS_TABLE_NAME = process.env.DYNAMODB_SYNC_TABLE_NAME || 'hive-flutter-sync-transactions';

class RevenueController {
  
  // Get live revenue data for a specific event
  async getLiveRevenue(event) {
    try {
      // Extract eventId from pathParameters.proxy
      const proxy = event.pathParameters?.proxy;
      if (!proxy) {
        return errorResponse('Event ID is required', 400);
      }
      
      // Extract eventId from proxy path (format: "liverevenue/{eventId}")
      const pathParts = proxy.split('/');
      if (pathParts.length < 2 || pathParts[0] !== 'liverevenue') {
        return errorResponse('Invalid path format', 400);
      }
      
      const eventId = pathParts[1];
      if (!eventId) {
        return errorResponse('Event ID is required', 400);
      }

      console.log(`Calculating live revenue for eventId: ${eventId}`);

      // Calculate topup data
      const topupData = await this.calculateTopupData(eventId);
      
      // Calculate redemption data
      const redemptionData = await this.calculateRedemptionData(eventId);
      
      // Calculate other metrics
      const otherMetrics = await this.calculateOtherMetrics(eventId);

      // Calculate correct balance: total_top_up_amount (already includes card fees) - total_redemption_amount
      const correctBalance = topupData.total_top_up_amount - redemptionData.total_redemption_amount;

      const response = {
        topups: {
          ...topupData,
          balance: correctBalance // Override balance with correct calculation
        },
        redemptions: redemptionData,
        left_over_amount: otherMetrics.left_over_amount,
        onsite_refunds: otherMetrics.onsite_refunds,
        wipe_card: otherMetrics.wipe_card,
        total_online_refund_amount: otherMetrics.total_online_refund_amount
      };

      return successResponse(response);

    } catch (error) {
      console.error('Error calculating live revenue:', error);
      return errorResponse('Failed to calculate live revenue', 500);
    }
  }

  // Calculate topup-related metrics
  async calculateTopupData(eventId) {
    try {
      console.log(`Calculating topup data for eventId: ${eventId}`);
      
      // Query all topup transactions for this event
      const params = {
        TableName: TOPUP_TABLE_NAME,
        FilterExpression: 'eventId = :eventId',
        ExpressionAttributeValues: {
          ':eventId': eventId
        }
      };

      const result = await dynamodb.scan(params).promise();
      const transactions = result.Items || [];

      console.log(`Found ${transactions.length} topup transactions`);

      let total_top_up_amount = 0;
      let no_of_topups = transactions.length;
      let total_upi_payment_amount = 0;
      let total_card_payment_amount = 0;
      let total_cash_payment_amount = 0;
      const uniqueCardUIDs = new Set(); // Track unique card UIDs for card fees

      // Process each transaction
      transactions.forEach(txn => {
        const topUpAmount = Number(txn.topUpAmount) || 0;
        total_top_up_amount += topUpAmount;

        // Track unique card UIDs for card fees calculation
        if (txn.cardUID) {
          uniqueCardUIDs.add(txn.cardUID);
        }

        // Categorize by payment method
        const paymentMethod = (txn.paymentMethod || '').toLowerCase();
        if (paymentMethod.includes('upi')) {
          total_upi_payment_amount += topUpAmount;
        } else if (paymentMethod.includes('card')) {
          total_card_payment_amount += topUpAmount;
        } else if (paymentMethod.includes('cash')) {
          total_cash_payment_amount += topUpAmount;
        } else {
          // Default to UPI if payment method is not specified
          total_upi_payment_amount += topUpAmount;
        }
      });

      // Calculate card fees (₹50 per unique cardUID)
      const card_fees = uniqueCardUIDs.size * 50;

      // Update total_top_up_amount to include card fees
      const total_top_up_amount_with_fees = total_top_up_amount + card_fees;

      // Calculate balance (will be updated based on your logic)
      const balance = total_top_up_amount_with_fees;

      return {
        total_top_up_amount: total_top_up_amount_with_fees, // Include card fees in total
        no_of_topups,
        card_fees,
        balance,
        total_upi_payment_amount,
        total_card_payment_amount,
        total_cash_payment_amount
      };

    } catch (error) {
      console.error('Error calculating topup data:', error);
      return {
        total_top_up_amount: 0,
        no_of_topups: 0,
        card_fees: 0,
        balance: 0,
        total_upi_payment_amount: 0,
        total_card_payment_amount: 0,
        total_cash_payment_amount: 0
      };
    }
  }

  // Calculate redemption-related metrics
  async calculateRedemptionData(eventId) {
    try {
      console.log(`Calculating redemption data for eventId: ${eventId}`);
      
      // Query all stall transactions for this event
      const params = {
        TableName: TRANSACTIONS_TABLE_NAME,
        FilterExpression: 'eventId = :eventId',
        ExpressionAttributeValues: {
          ':eventId': eventId
        }
      };

      const result = await dynamodb.scan(params).promise();
      const transactions = result.Items || [];

      console.log(`Found ${transactions.length} redemption transactions`);

      let total_redemption_amount = 0;
      let total_rfid_sales = transactions.length;

      // Process each transaction
      transactions.forEach(txn => {
        const redemptionAmount = Number(txn.totalAmount) || 0;
        total_redemption_amount += redemptionAmount;
      });

      return {
        total_redemption_amount,
        total_rfid_sales
      };

    } catch (error) {
      console.error('Error calculating redemption data:', error);
      return {
        total_redemption_amount: 0,
        total_rfid_sales: 0
      };
    }
  }

  // Calculate other metrics (static values for now)
  async calculateOtherMetrics(eventId) {
    try {
      console.log(`Calculating other metrics for eventId: ${eventId}`);
      
      // For now, return static values as requested
      // These can be calculated from actual data later
      return {
        left_over_amount: 15000.00,  // Static value
        onsite_refunds: {
          total_amount: 2500.00,    // Static value
          cards_count: 15           // Static value
        },
        wipe_card: {
          total_amount: 1200.00,    // Static value
          cards_count: 8            // Static value
        },
        total_online_refund_amount: 5000.00  // Static value
      };

    } catch (error) {
      console.error('Error calculating other metrics:', error);
      return {
        left_over_amount: 0,
        onsite_refunds: {
          total_amount: 0,
          cards_count: 0
        },
        wipe_card: {
          total_amount: 0,
          cards_count: 0
        },
        total_online_refund_amount: 0
      };
    }
  }

  // Get topups breakdown by operator
  async getTopupsByOperator(event) {
    try {
      // Extract eventId from pathParameters.proxy
      const proxy = event.pathParameters?.proxy;
      if (!proxy) {
        return errorResponse('Event ID is required', 400);
      }
      
      // Extract eventId from proxy path (format: "liverevenue/{eventId}/topups")
      const pathParts = proxy.split('/');
      if (pathParts.length < 2 || pathParts[0] !== 'liverevenue') {
        return errorResponse('Invalid path format', 400);
      }
      
      const eventId = pathParts[1];
      if (!eventId) {
        return errorResponse('Event ID is required', 400);
      }

      console.log(`Calculating topups by operator for eventId: ${eventId}`);

      // Query all topup transactions for this event
      const params = {
        TableName: TOPUP_TABLE_NAME,
        FilterExpression: 'eventId = :eventId',
        ExpressionAttributeValues: {
          ':eventId': eventId
        }
      };

      const result = await dynamodb.scan(params).promise();
      const transactions = result.Items || [];

      console.log(`Found ${transactions.length} topup transactions`);

      // Group by operatorUsername
      const operatorMap = {};
      let totalTopupsAmount = 0;

      transactions.forEach(txn => {
        const operator = txn.operatorUsername || 'Unknown';
        const topUpAmount = Number(txn.topUpAmount) || 0;

        if (!operatorMap[operator]) {
          operatorMap[operator] = {
            name: operator,
            total_sales: 0,
            topup_amount: 0
          };
        }

        operatorMap[operator].total_sales += 1;
        operatorMap[operator].topup_amount += topUpAmount;
        totalTopupsAmount += topUpAmount;
      });

      // Add card fees to total
      const uniqueCards = new Set(transactions.map(t => t.cardUID).filter(c => c));
      const cardFees = uniqueCards.size * 50;
      totalTopupsAmount += cardFees;

      // Convert to array and sort by topup_amount DESC
      const topups = Object.values(operatorMap).sort((a, b) => b.topup_amount - a.topup_amount);

      return successResponse({
        total_topups_amount: totalTopupsAmount,
        topups: topups
      });

    } catch (error) {
      console.error('Error getting topups by operator:', error);
      return errorResponse('Failed to get topups by operator', 500);
    }
  }

  // Get redemptions breakdown by vendor
  async getRedemptionsByVendor(event) {
    try {
      // Extract eventId from pathParameters.proxy
      const proxy = event.pathParameters?.proxy;
      if (!proxy) {
        return errorResponse('Event ID is required', 400);
      }
      
      // Extract eventId from proxy path (format: "liverevenue/{eventId}/redemptions")
      const pathParts = proxy.split('/');
      if (pathParts.length < 2 || pathParts[0] !== 'liverevenue') {
        return errorResponse('Invalid path format', 400);
      }
      
      const eventId = pathParts[1];
      if (!eventId) {
        return errorResponse('Event ID is required', 400);
      }

      console.log(`Calculating redemptions by vendor for eventId: ${eventId}`);

      // Query all redemption transactions for this event
      const params = {
        TableName: TRANSACTIONS_TABLE_NAME,
        FilterExpression: 'eventId = :eventId',
        ExpressionAttributeValues: {
          ':eventId': eventId
        }
      };

      const result = await dynamodb.scan(params).promise();
      const transactions = result.Items || [];

      console.log(`Found ${transactions.length} redemption transactions`);

      // Group by vendorUsername
      const vendorMap = {};
      let totalRedemptionAmount = 0;

      transactions.forEach(txn => {
        const vendor = txn.vendorUsername || 'Unknown';
        const totalAmount = Number(txn.totalAmount) || 0;
        const deviceId = txn.deviceId || 'Unknown';

        if (!vendorMap[vendor]) {
          vendorMap[vendor] = {
            name: vendor,
            machines_count: new Set(),
            total_orders: 0,
            total_sale: 0
          };
        }

        vendorMap[vendor].machines_count.add(deviceId);
        vendorMap[vendor].total_orders += 1;
        vendorMap[vendor].total_sale += totalAmount;
        totalRedemptionAmount += totalAmount;
      });

      // Convert Set to count and sort by total_sale DESC
      const redemptions = Object.values(vendorMap)
        .map(v => ({
          name: v.name,
          machines_count: v.machines_count.size,
          total_orders: v.total_orders,
          total_sale: v.total_sale
        }))
        .sort((a, b) => b.total_sale - a.total_sale);

      return successResponse({
        total_redemption_amount: totalRedemptionAmount,
        redemptions: redemptions
      });

    } catch (error) {
      console.error('Error getting redemptions by vendor:', error);
      return errorResponse('Failed to get redemptions by vendor', 500);
    }
  }
}

module.exports = RevenueController;
