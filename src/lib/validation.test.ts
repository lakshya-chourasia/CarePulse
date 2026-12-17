import test from 'node:test';
import assert from 'node:assert/strict';
import {
  parsePositiveIntId,
  validateDoctorInput,
  validateLoginInput,
  validateMappingInput,
  validatePatientInput,
  validateProfileUpdateInput,
  validateRegisterInput,
} from './validation';

test('parsePositiveIntId accepts positive integer strings and rejects invalid input', () => {
  assert.equal(parsePositiveIntId('42'), 42);
  assert.equal(parsePositiveIntId(7), 7);
  assert.equal(parsePositiveIntId('0'), null);
  assert.equal(parsePositiveIntId('-3'), null);
  assert.equal(parsePositiveIntId('12abc'), null);
  assert.equal(parsePositiveIntId(null), null);
});

test('validateRegisterInput enforces name, email, and password length', () => {
  const valid = validateRegisterInput({
    name: '  Dr. Maya Lin  ',
    email: 'Maya@Hospital.ORG',
    password: 'StrongPassword123',
  });
  assert.equal(valid.ok, true);
  if (valid.ok) {
    assert.equal(valid.data.name, 'Dr. Maya Lin');
    assert.equal(valid.data.email, 'maya@hospital.org');
  }

  const invalid = validateRegisterInput({
    name: 'A',
    email: 'not-an-email',
    password: 'short',
  });
  assert.equal(invalid.ok, false);
  if (!invalid.ok) {
    assert.ok(invalid.errors.name);
    assert.ok(invalid.errors.email);
    assert.ok(invalid.errors.password);
  }
});

test('validateLoginInput rejects missing fields', () => {
  const invalid = validateLoginInput({ email: '', password: '' });
  assert.equal(invalid.ok, false);
});

test('validatePatientInput normalizes snake_case and camelCase fields', () => {
  const res = validatePatientInput({
    name: 'Rohan Sharma',
    age: '29',
    gender: 'male',
    phone: '+1-555-0192',
    address: '18 Harbor Street',
    blood_group: 'B+',
    medical_history: 'Mild asthma',
  });
  assert.equal(res.ok, true);
  if (res.ok) {
    assert.equal(res.data.age, 29);
    assert.equal(res.data.gender, 'Male');
    assert.equal(res.data.bloodGroup, 'B+');
    assert.equal(res.data.medicalHistory, 'Mild asthma');
  }
});

test('validatePatientInput rejects out-of-range age and invalid gender', () => {
  const res = validatePatientInput({
    name: 'Rohan',
    age: 210,
    gender: 'Unknown',
    phone: '12345',
    address: '18 Harbor St',
  });
  assert.equal(res.ok, false);
  if (!res.ok) {
    assert.ok(res.errors.age);
    assert.ok(res.errors.gender);
  }
});

test('validateDoctorInput normalizes license number and specialization', () => {
  const res = validateDoctorInput({
    name: 'Dr. Elena Rostova',
    email: 'ELENA@CLINIC.COM',
    phone: '+1-555-0108',
    specialization: 'Cardiology',
    license_number: 'md-9082',
    experience_years: 14,
    hospital_name: 'St. Jude Medical',
  });
  assert.equal(res.ok, true);
  if (res.ok) {
    assert.equal(res.data.email, 'elena@clinic.com');
    assert.equal(res.data.licenseNumber, 'MD-9082');
    assert.equal(res.data.experienceYears, 14);
  }
});

test('validateMappingInput accepts patient/doctor aliases', () => {
  const res = validateMappingInput({ patient: 3, doctor: '5', notes: 'Follow up' });
  assert.equal(res.ok, true);
  if (res.ok) {
    assert.equal(res.data.patientId, 3);
    assert.equal(res.data.doctorId, 5);
    assert.equal(res.data.notes, 'Follow up');
  }
});

test('validateRegisterInput allows 150-char names and validatePatientInput rejects non-string optional fields', () => {
  const longName = 'A'.repeat(150);
  const reg = validateRegisterInput({
    name: longName,
    email: 'long@clinic.org',
    password: 'StrongPassword123',
  });
  assert.equal(reg.ok, true);

  const badPatient = validatePatientInput({
    name: 'Aarav Mehta',
    age: 34,
    gender: 'Male',
    phone: '+1-555-0142',
    address: '42 Cedar Ave',
    blood_group: 12345,
  });
  assert.equal(badPatient.ok, false);
  if (!badPatient.ok) {
    assert.ok(badPatient.errors.blood_group);
  }
});

test('validateProfileUpdateInput validates trimmed display name', () => {
  const okRes = validateProfileUpdateInput({ name: '  Dr. Priya Nair  ' });
  assert.equal(okRes.ok, true);
  if (okRes.ok) {
    assert.equal(okRes.data.name, 'Dr. Priya Nair');
  }
  const badRes = validateProfileUpdateInput({ name: 'X' });
  assert.equal(badRes.ok, false);
});
