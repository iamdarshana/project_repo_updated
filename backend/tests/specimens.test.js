const request = require('supertest');
const app = require('../server');
const { User, Specimen } = require('../models');

describe('Specimens CRUD Tests', () => {
  let userToken, adminToken, userId;

  const testUser = {
    firstName: 'Test',
    lastName: 'User',
    email: 'test@example.com',
    password: 'TestPass123',
    role: 'researcher'
  };

  const adminUser = {
    firstName: 'Admin',
    lastName: 'User',
    email: 'admin@example.com',
    password: 'AdminPass123',
    role: 'admin'
  };

  const testSpecimen = {
    specimenId: 'SPEC001',
    type: 'blood',
    quantity: 10.5,
    unit: 'ml',
    collectionDate: '2023-12-01',
    quality: 'good',
    donorId: 'DONOR001'
  };

  beforeAll(async () => {
    // Create test users and get tokens
    const userResponse = await request(app)
      .post('/api/auth/register')
      .send(testUser);
    userToken = userResponse.body.token;
    userId = userResponse.body.user.id;

    const adminResponse = await request(app)
      .post('/api/auth/register')
      .send(adminUser);
    adminToken = adminResponse.body.token;
  });

  beforeEach(async () => {
    // Clean up specimens before each test
    await Specimen.destroy({ where: {} });
  });

  describe('POST /api/specimens', () => {
    test('should create a new specimen with valid data', async () => {
      const response = await request(app)
        .post('/api/specimens')
        .set('Authorization', `Bearer ${userToken}`)
        .send(testSpecimen)
        .expect(201);

      expect(response.body).toHaveProperty('message', 'Specimen created successfully');
      expect(response.body).toHaveProperty('data');
      expect(response.body.data).toHaveProperty('specimenId', testSpecimen.specimenId);
      expect(response.body.data).toHaveProperty('type', testSpecimen.type);
      expect(response.body.data).toHaveProperty('createdBy', userId);
    });

    test('should not create specimen without authentication', async () => {
      const response = await request(app)
        .post('/api/specimens')
        .send(testSpecimen)
        .expect(401);

      expect(response.body).toHaveProperty('message', 'Access token required');
    });

    test('should not create specimen with invalid data', async () => {
      const invalidSpecimen = {
        specimenId: '', // Empty required field
        type: 'invalid_type',
        quantity: -5 // Negative quantity
      };

      const response = await request(app)
        .post('/api/specimens')
        .set('Authorization', `Bearer ${userToken}`)
        .send(invalidSpecimen)
        .expect(400);

      expect(response.body).toHaveProperty('message', 'Validation errors');
    });
  });

  describe('GET /api/specimens', () => {
    beforeEach(async () => {
      // Create test specimens
      await Specimen.create({ ...testSpecimen, createdBy: userId });
      await Specimen.create({
        ...testSpecimen,
        specimenId: 'SPEC002',
        type: 'tissue',
        createdBy: userId
      });
    });

    test('should get all specimens with authentication', async () => {
      const response = await request(app)
        .get('/api/specimens')
        .set('Authorization', `Bearer ${userToken}`)
        .expect(200);

      expect(response.body).toHaveProperty('message', 'Specimens retrieved successfully');
      expect(response.body).toHaveProperty('data');
      expect(response.body.data).toHaveLength(2);
      expect(response.body).toHaveProperty('pagination');
    });

    test('should filter specimens by type', async () => {
      const response = await request(app)
        .get('/api/specimens?type=blood')
        .set('Authorization', `Bearer ${userToken}`)
        .expect(200);

      expect(response.body.data).toHaveLength(1);
      expect(response.body.data[0]).toHaveProperty('type', 'blood');
    });

    test('should not get specimens without authentication', async () => {
      const response = await request(app)
        .get('/api/specimens')
        .expect(401);

      expect(response.body).toHaveProperty('message', 'Access token required');
    });
  });

  describe('GET /api/specimens/:id', () => {
    let specimenId;

    beforeEach(async () => {
      const specimen = await Specimen.create({ ...testSpecimen, createdBy: userId });
      specimenId = specimen.id;
    });

    test('should get single specimen by ID', async () => {
      const response = await request(app)
        .get(`/api/specimens/${specimenId}`)
        .set('Authorization', `Bearer ${userToken}`)
        .expect(200);

      expect(response.body).toHaveProperty('message', 'Specimen retrieved successfully');
      expect(response.body.data).toHaveProperty('id', specimenId);
      expect(response.body.data).toHaveProperty('specimenId', testSpecimen.specimenId);
    });

    test('should return 404 for non-existent specimen', async () => {
      const response = await request(app)
        .get('/api/specimens/99999')
        .set('Authorization', `Bearer ${userToken}`)
        .expect(404);

      expect(response.body).toHaveProperty('message', 'Specimen not found');
    });
  });

  describe('PUT /api/specimens/:id', () => {
    let specimenId;

    beforeEach(async () => {
      const specimen = await Specimen.create({ ...testSpecimen, createdBy: userId });
      specimenId = specimen.id;
    });

    test('should update specimen by creator', async () => {
      const updateData = {
        quantity: 8.0,
        notes: 'Updated specimen notes'
      };

      const response = await request(app)
        .put(`/api/specimens/${specimenId}`)
        .set('Authorization', `Bearer ${userToken}`)
        .send(updateData)
        .expect(200);

      expect(response.body).toHaveProperty('message', 'Specimen updated successfully');
      expect(response.body.data).toHaveProperty('quantity', '8.00');
      expect(response.body.data).toHaveProperty('notes', updateData.notes);
    });

    test('should allow admin to update any specimen', async () => {
      const updateData = { quantity: 12.0 };

      const response = await request(app)
        .put(`/api/specimens/${specimenId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send(updateData)
        .expect(200);

      expect(response.body).toHaveProperty('message', 'Specimen updated successfully');
      expect(response.body.data).toHaveProperty('quantity', '12.00');
    });
  });

  describe('DELETE /api/specimens/:id', () => {
    let specimenId;

    beforeEach(async () => {
      const specimen = await Specimen.create({ ...testSpecimen, createdBy: userId });
      specimenId = specimen.id;
    });

    test('should delete specimen by admin', async () => {
      const response = await request(app)
        .delete(`/api/specimens/${specimenId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);

      expect(response.body).toHaveProperty('message', 'Specimen deleted successfully');

      // Verify specimen is deleted
      const getResponse = await request(app)
        .get(`/api/specimens/${specimenId}`)
        .set('Authorization', `Bearer ${userToken}`)
        .expect(404);
    });

    test('should not allow regular user to delete specimen', async () => {
      // Create another user
      const otherUser = {
        firstName: 'Other',
        lastName: 'User',
        email: 'other@example.com',
        password: 'OtherPass123',
        role: 'researcher'
      };

      const otherUserResponse = await request(app)
        .post('/api/auth/register')
        .send(otherUser);

      const response = await request(app)
        .delete(`/api/specimens/${specimenId}`)
        .set('Authorization', `Bearer ${otherUserResponse.body.token}`)
        .expect(403);

      expect(response.body).toHaveProperty('message', 'Not authorized to delete this specimen');
    });
  });
});
