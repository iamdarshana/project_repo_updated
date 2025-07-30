const request = require('supertest');
const app = require('../server');
const { User, Specimen, Project } = require('../models');

describe('Reports Download Tests', () => {
  let userToken, userId;

  const testUser = {
    firstName: 'Test',
    lastName: 'User',
    email: 'test@example.com',
    password: 'TestPass123',
    role: 'researcher'
  };

  beforeAll(async () => {
    // Create test user and get token
    const userResponse = await request(app)
      .post('/api/auth/register')
      .send(testUser);
    userToken = userResponse.body.token;
    userId = userResponse.body.user.id;

    // Create test data for reports
    await Specimen.create({
      specimenId: 'SPEC001',
      type: 'blood',
      quantity: 10.5,
      unit: 'ml',
      collectionDate: '2023-12-01',
      quality: 'good',
      createdBy: userId
    });

    await Project.create({
      title: 'Test Project',
      projectCode: 'PROJ001',
      principalInvestigator: 'Dr. Test',
      startDate: '2023-12-01',
      status: 'active',
      createdBy: userId
    });
  });

  describe('GET /api/reports/specimens', () => {
    test('should download specimens report in CSV format', async () => {
      const response = await request(app)
        .get('/api/reports/specimens?format=csv')
        .set('Authorization', `Bearer ${userToken}`)
        .expect(200);

      expect(response.headers['content-type']).toBe('text/csv; charset=utf-8');
      expect(response.headers['content-disposition']).toMatch(/attachment; filename="specimens-report-.*\.csv"/);
      expect(response.text).toContain('Specimen ID');
      expect(response.text).toContain('SPEC001');
    });

    test('should download specimens report in PDF format', async () => {
      const response = await request(app)
        .get('/api/reports/specimens?format=pdf')
        .set('Authorization', `Bearer ${userToken}`)
        .expect(200);

      expect(response.headers['content-type']).toBe('application/pdf');
      expect(response.headers['content-disposition']).toMatch(/attachment; filename="specimens-report-.*\.pdf"/);
      expect(response.body).toBeInstanceOf(Buffer);
    });

    test('should filter specimens report by type', async () => {
      const response = await request(app)
        .get('/api/reports/specimens?format=csv&type=blood')
        .set('Authorization', `Bearer ${userToken}`)
        .expect(200);

      expect(response.text).toContain('SPEC001');
      expect(response.text).toContain('blood');
    });

    test('should return error for invalid format', async () => {
      const response = await request(app)
        .get('/api/reports/specimens?format=invalid')
        .set('Authorization', `Bearer ${userToken}`)
        .expect(400);

      expect(response.body).toHaveProperty('message', 'Invalid format. Use csv or pdf');
    });

    test('should require authentication for reports', async () => {
      const response = await request(app)
        .get('/api/reports/specimens?format=csv')
        .expect(401);

      expect(response.body).toHaveProperty('message', 'Access token required');
    });
  });

  describe('GET /api/reports/projects', () => {
    test('should download projects report in CSV format', async () => {
      const response = await request(app)
        .get('/api/reports/projects?format=csv')
        .set('Authorization', `Bearer ${userToken}`)
        .expect(200);

      expect(response.headers['content-type']).toBe('text/csv; charset=utf-8');
      expect(response.text).toContain('Project Code');
      expect(response.text).toContain('PROJ001');
    });

    test('should filter projects report by status', async () => {
      const response = await request(app)
        .get('/api/reports/projects?format=csv&status=active')
        .set('Authorization', `Bearer ${userToken}`)
        .expect(200);

      expect(response.text).toContain('PROJ001');
      expect(response.text).toContain('active');
    });
  });
});
