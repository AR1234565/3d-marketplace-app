#!/usr/bin/env node

/**
 * 🧪 Comprehensive Role Management Test Suite
 * Tests all promotion/demotion scenarios for each role level
 */

const BASE_URL = 'http://localhost:3001';

// Test data - replace with actual user IDs and tokens
const TEST_USERS = {
  FOUNDER: {
    id: 'f2a6afaa-aa28-4920-8102-6d22a3f6de0d',
    token: 'founder-token-here',
    email: 'founder@example.com'
  },
  SUPER_ADMIN: {
    id: '585ac1bc-081a-4966-9e5e-004d0b475cbb',
    token: 'super-admin-token-here',
    email: 'superadmin@example.com'
  },
  ADMIN: {
    id: 'admin-id-here',
    token: 'admin-token-here',
    email: 'admin@example.com'
  },
  MODERATOR: {
    id: 'moderator-id-here',
    token: 'moderator-token-here',
    email: 'moderator@example.com'
  },
  CREATOR: {
    id: 'creator-id-here',
    token: 'creator-token-here',
    email: 'creator@example.com'
  },
  BUYER: {
    id: 'buyer-id-here',
    token: 'buyer-token-here',
    email: 'buyer@example.com'
  }
};

const ROLE_LEVELS = {
  BUYER: 0,
  CREATOR: 1,
  MODERATOR: 2,
  ADMIN: 3,
  SUPER_ADMIN: 4,
  FOUNDER: 5
};

class RoleTester {
  constructor() {
    this.results = [];
    this.passed = 0;
    this.failed = 0;
  }

  async makeRequest(method, endpoint, data, token) {
    try {
      const response = await fetch(`${BASE_URL}${endpoint}`, {
        method,
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: data ? JSON.stringify(data) : undefined
      });
      
      const result = await response.json();
      return {
        status: response.status,
        data: result,
        success: response.ok
      };
    } catch (error) {
      return {
        status: 0,
        data: { error: error.message },
        success: false
      };
    }
  }

  async testDirectPromotion(callerRole, targetUserId, newRole, expectedSuccess) {
    const caller = TEST_USERS[callerRole];
    const result = await this.makeRequest('POST', '/api/admin/roles/promote', {
      userId: targetUserId,
      newRole,
      reason: `Test promotion by ${callerRole}`
    }, caller.token);

    this.logResult(
      `Direct Promotion: ${callerRole} → ${newRole}`,
      expectedSuccess,
      result,
      `Expected: ${expectedSuccess ? 'SUCCESS' : 'FAILURE'}`
    );
  }

  async testDirectDemotion(callerRole, targetUserId, newRole, expectedSuccess) {
    const caller = TEST_USERS[callerRole];
    const result = await this.makeRequest('POST', '/api/admin/roles/demote', {
      userId: targetUserId,
      newRole,
      reason: `Test demotion by ${callerRole}`
    }, caller.token);

    this.logResult(
      `Direct Demotion: ${callerRole} → ${newRole}`,
      expectedSuccess,
      result,
      `Expected: ${expectedSuccess ? 'SUCCESS' : 'FAILURE'}`
    );
  }

  async testInvitationPromotion(callerRole, targetEmail, targetRole, expectedSuccess) {
    const caller = TEST_USERS[callerRole];
    const result = await this.makeRequest('POST', '/api/admin/roles/invite', {
      email: targetEmail,
      targetRole,
      reason: `Test invitation promotion by ${callerRole}`
    }, caller.token);

    this.logResult(
      `Invitation Promotion: ${callerRole} → ${targetRole}`,
      expectedSuccess,
      result,
      `Expected: ${expectedSuccess ? 'SUCCESS' : 'FAILURE'}`
    );
  }

  async testInvitationDemotion(callerRole, targetEmail, targetRole, expectedSuccess) {
    const caller = TEST_USERS[callerRole];
    const result = await this.makeRequest('POST', '/api/admin/roles/invite', {
      email: targetEmail,
      targetRole,
      reason: `Test invitation demotion by ${callerRole}`
    }, caller.token);

    this.logResult(
      `Invitation Demotion: ${callerRole} → ${targetRole}`,
      expectedSuccess,
      result,
      `Expected: ${expectedSuccess ? 'SUCCESS' : 'FAILURE'}`
    );
  }

  logResult(testName, expectedSuccess, result, details) {
    const success = result.success === expectedSuccess;
    const status = success ? '✅ PASS' : '❌ FAIL';
    
    this.results.push({
      test: testName,
      status,
      expected: expectedSuccess,
      actual: result.success,
      httpStatus: result.status,
      response: result.data,
      details
    });

    if (success) {
      this.passed++;
    } else {
      this.failed++;
    }

    console.log(`${status} ${testName}`);
    console.log(`   HTTP: ${result.status} | Expected: ${expectedSuccess ? 'SUCCESS' : 'FAILURE'} | Actual: ${result.success ? 'SUCCESS' : 'FAILURE'}`);
    if (result.data.error) {
      console.log(`   Error: ${result.data.error}`);
    }
    console.log('');
  }

  async runAllTests() {
    console.log('🧪 Starting Comprehensive Role Management Tests\n');

    // FOUNDER Tests - Should work for all scenarios
    console.log('📋 FOUNDER Tests:');
    await this.testDirectPromotion('FOUNDER', TEST_USERS.CREATOR.id, 'SUPER_ADMIN', true);
    await this.testDirectPromotion('FOUNDER', TEST_USERS.CREATOR.id, 'ADMIN', true);
    await this.testDirectPromotion('FOUNDER', TEST_USERS.CREATOR.id, 'MODERATOR', true);
    await this.testDirectDemotion('FOUNDER', TEST_USERS.SUPER_ADMIN.id, 'CREATOR', true);
    await this.testDirectDemotion('FOUNDER', TEST_USERS.ADMIN.id, 'CREATOR', true);
    await this.testDirectDemotion('FOUNDER', TEST_USERS.MODERATOR.id, 'CREATOR', true);
    await this.testInvitationPromotion('FOUNDER', TEST_USERS.CREATOR.email, 'SUPER_ADMIN', true);
    await this.testInvitationDemotion('FOUNDER', TEST_USERS.SUPER_ADMIN.email, 'CREATOR', true);

    // SUPER_ADMIN Tests
    console.log('📋 SUPER_ADMIN Tests:');
    await this.testDirectPromotion('SUPER_ADMIN', TEST_USERS.CREATOR.id, 'ADMIN', true);
    await this.testDirectPromotion('SUPER_ADMIN', TEST_USERS.CREATOR.id, 'MODERATOR', true);
    await this.testDirectPromotion('SUPER_ADMIN', TEST_USERS.CREATOR.id, 'SUPER_ADMIN', false); // Should fail
    await this.testDirectDemotion('SUPER_ADMIN', TEST_USERS.ADMIN.id, 'CREATOR', false); // Should fail - use invitation
    await this.testInvitationDemotion('SUPER_ADMIN', TEST_USERS.ADMIN.email, 'CREATOR', true);
    await this.testInvitationDemotion('SUPER_ADMIN', TEST_USERS.MODERATOR.email, 'CREATOR', true);
    await this.testInvitationDemotion('SUPER_ADMIN', TEST_USERS.SUPER_ADMIN.email, 'CREATOR', false); // Should fail

    // ADMIN Tests
    console.log('📋 ADMIN Tests:');
    await this.testDirectPromotion('ADMIN', TEST_USERS.CREATOR.id, 'MODERATOR', true);
    await this.testDirectPromotion('ADMIN', TEST_USERS.CREATOR.id, 'ADMIN', false); // Should fail
    await this.testDirectPromotion('ADMIN', TEST_USERS.CREATOR.id, 'SUPER_ADMIN', false); // Should fail
    await this.testDirectDemotion('ADMIN', TEST_USERS.MODERATOR.id, 'CREATOR', false); // Should fail - use invitation
    await this.testInvitationDemotion('ADMIN', TEST_USERS.MODERATOR.email, 'CREATOR', true);
    await this.testInvitationDemotion('ADMIN', TEST_USERS.ADMIN.email, 'CREATOR', false); // Should fail

    // MODERATOR Tests - Should fail for all
    console.log('📋 MODERATOR Tests:');
    await this.testDirectPromotion('MODERATOR', TEST_USERS.CREATOR.id, 'ADMIN', false);
    await this.testDirectDemotion('MODERATOR', TEST_USERS.CREATOR.id, 'BUYER', false);
    await this.testInvitationPromotion('MODERATOR', TEST_USERS.CREATOR.email, 'ADMIN', false);
    await this.testInvitationDemotion('MODERATOR', TEST_USERS.CREATOR.email, 'BUYER', false);

    // CREATOR Tests - Should fail for all
    console.log('📋 CREATOR Tests:');
    await this.testDirectPromotion('CREATOR', TEST_USERS.BUYER.id, 'MODERATOR', false);
    await this.testDirectDemotion('CREATOR', TEST_USERS.BUYER.id, 'BUYER', false);
    await this.testInvitationPromotion('CREATOR', TEST_USERS.BUYER.email, 'MODERATOR', false);
    await this.testInvitationDemotion('CREATOR', TEST_USERS.BUYER.email, 'BUYER', false);

    // BUYER Tests - Should fail for all
    console.log('📋 BUYER Tests:');
    await this.testDirectPromotion('BUYER', TEST_USERS.CREATOR.id, 'MODERATOR', false);
    await this.testDirectDemotion('BUYER', TEST_USERS.CREATOR.id, 'BUYER', false);
    await this.testInvitationPromotion('BUYER', TEST_USERS.CREATOR.email, 'MODERATOR', false);
    await this.testInvitationDemotion('BUYER', TEST_USERS.CREATOR.email, 'BUYER', false);

    this.printSummary();
  }

  printSummary() {
    console.log('\n📊 Test Summary:');
    console.log(`✅ Passed: ${this.passed}`);
    console.log(`❌ Failed: ${this.failed}`);
    console.log(`📈 Total: ${this.passed + this.failed}`);
    console.log(`🎯 Success Rate: ${((this.passed / (this.passed + this.failed)) * 100).toFixed(1)}%`);

    if (this.failed > 0) {
      console.log('\n❌ Failed Tests:');
      this.results
        .filter(r => r.status === '❌ FAIL')
        .forEach(r => {
          console.log(`   ${r.test}: ${r.response.error || 'Unknown error'}`);
        });
    }
  }
}

// Run tests if this file is executed directly
if (require.main === module) {
  const tester = new RoleTester();
  tester.runAllTests().catch(console.error);
}

module.exports = RoleTester;
