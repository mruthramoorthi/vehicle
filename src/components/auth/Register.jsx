import React, { useState, useEffect, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { authService } from '../../services/api';

const COUNTRY_CODES = [
  { code: '+91', label: 'IN +91' },
  { code: '+1', label: 'US/CA +1' },
  { code: '+44', label: 'UK +44' },
  { code: '+61', label: 'AU +61' },
  { code: '+971', label: 'UAE +971' },
  { code: '+65', label: 'SG +65' },
];

const NAME_REGEX = /^[A-Za-z ]{3,}$/;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const USERNAME_REGEX = /^[a-zA-Z0-9_]{4,20}$/;

const Register = () => {
  const [formData, setFormData] = useState({
    name: '',
    countryCode: '+91',
    mobileNumber: '',
    username: '',
    email: '',
    password: '',
    confirmPassword: '',
    role: 'customer'
  });
  const [fieldErrors, setFieldErrors] = useState({});
  const [usernameStatus, setUsernameStatus] = useState(null); // null | 'checking' | 'available' | 'taken'
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const usernameCheckTimer = useRef(null);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));

    if (name === 'username') {
      setUsernameStatus(null);
      if (usernameCheckTimer.current) clearTimeout(usernameCheckTimer.current);

      if (!USERNAME_REGEX.test(value)) {
        return;
      }

      usernameCheckTimer.current = setTimeout(async () => {
        setUsernameStatus('checking');
        try {
          const result = await authService.checkUsername(value);
          setUsernameStatus(result.available ? 'available' : 'taken');
        } catch {
          setUsernameStatus(null);
        }
      }, 500);
    }
  };

  useEffect(() => {
    return () => {
      if (usernameCheckTimer.current) clearTimeout(usernameCheckTimer.current);
    };
  }, []);

  const validate = () => {
    const errors = {};

    if (!NAME_REGEX.test(formData.name.trim())) {
      errors.name = 'Only letters and spaces, at least 3 letters';
    }

    if (!/^\d{6,12}$/.test(formData.mobileNumber.trim())) {
      errors.mobileNumber = 'Enter a valid phone number (6-12 digits)';
    }

    if (!USERNAME_REGEX.test(formData.username.trim())) {
      errors.username = '4-20 characters: letters, numbers, underscores only';
    } else if (usernameStatus === 'taken') {
      errors.username = 'This username is already taken';
    }

    if (!EMAIL_REGEX.test(formData.email.trim())) {
      errors.email = 'Enter a valid email address';
    }

    if (formData.password.length < 6) {
      errors.password = 'Password must be at least 6 characters';
    }

    if (formData.password !== formData.confirmPassword) {
      errors.confirmPassword = 'Passwords do not match';
    }

    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (!validate()) {
      setError('Please fix the highlighted fields');
      return;
    }

    setLoading(true);

    try {
      const registerData = {
        name: formData.name.trim(),
        mobile: `${formData.countryCode}${formData.mobileNumber.trim()}`,
        username: formData.username.trim(),
        email: formData.email.trim(),
        password: formData.password,
        role: formData.role
      };
      const result = await authService.register(registerData);
      if (result.success) {
        setSuccess(result.message);
        sessionStorage.setItem('pendingVerificationEmail', formData.email.trim());
        setTimeout(() => navigate('/verify-otp'), 1500);
      }
    } catch (err) {
      setError(err.message || 'Registration failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const usernameHint = () => {
    if (usernameStatus === 'checking') return <span className="text-gray-500">Checking availability...</span>;
    if (usernameStatus === 'available') return <span className="text-green-600">Username is available</span>;
    if (usernameStatus === 'taken') return <span className="text-red-600">Username already taken</span>;
    return null;
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-md w-full space-y-8">
        <div>
          <h2 className="mt-6 text-center text-3xl font-extrabold text-gray-900">
            Create your account
          </h2>
          <p className="mt-2 text-center text-sm text-gray-600">
            Already have an account?{' '}
            <Link to="/login" className="font-medium text-blue-600 hover:text-blue-500">
              Sign in
            </Link>
          </p>
        </div>

        <form className="mt-8 space-y-4" onSubmit={handleSubmit} noValidate>
          <div>
            <label htmlFor="name" className="block text-sm font-medium text-gray-700">Full Name</label>
            <input
              id="name"
              name="name"
              type="text"
              value={formData.name}
              onChange={handleChange}
              className="mt-1 input-field"
              placeholder="Full Name"
            />
            {fieldErrors.name && <p className="text-xs text-red-600 mt-1">{fieldErrors.name}</p>}
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700">Mobile Number</label>
            <div className="mt-1 flex gap-2">
              <select
                name="countryCode"
                value={formData.countryCode}
                onChange={handleChange}
                className="input-field w-32 shrink-0"
              >
                {COUNTRY_CODES.map((c) => (
                  <option key={c.code} value={c.code}>{c.label}</option>
                ))}
              </select>
              <input
                name="mobileNumber"
                type="tel"
                value={formData.mobileNumber}
                onChange={handleChange}
                className="input-field flex-1"
                placeholder="9876543210"
              />
            </div>
            {fieldErrors.mobileNumber && <p className="text-xs text-red-600 mt-1">{fieldErrors.mobileNumber}</p>}
          </div>

          <div>
            <label htmlFor="username" className="block text-sm font-medium text-gray-700">Username</label>
            <input
              id="username"
              name="username"
              type="text"
              value={formData.username}
              onChange={handleChange}
              className="mt-1 input-field"
              placeholder="Username"
              autoComplete="off"
            />
            <div className="text-xs mt-1">{usernameHint()}</div>
            {fieldErrors.username && <p className="text-xs text-red-600 mt-1">{fieldErrors.username}</p>}
          </div>

          <div>
            <label htmlFor="email" className="block text-sm font-medium text-gray-700">Email</label>
            <input
              id="email"
              name="email"
              type="email"
              value={formData.email}
              onChange={handleChange}
              className="mt-1 input-field"
              placeholder="Email"
            />
            {fieldErrors.email && <p className="text-xs text-red-600 mt-1">{fieldErrors.email}</p>}
          </div>

          <div>
            <label htmlFor="password" className="block text-sm font-medium text-gray-700">Password</label>
            <input
              id="password"
              name="password"
              type="password"
              value={formData.password}
              onChange={handleChange}
              className="mt-1 input-field"
              placeholder="Password (min 6 characters)"
            />
            {fieldErrors.password && <p className="text-xs text-red-600 mt-1">{fieldErrors.password}</p>}
          </div>

          <div>
            <label htmlFor="confirmPassword" className="block text-sm font-medium text-gray-700">Confirm Password</label>
            <input
              id="confirmPassword"
              name="confirmPassword"
              type="password"
              value={formData.confirmPassword}
              onChange={handleChange}
              className="mt-1 input-field"
              placeholder="Confirm Password"
            />
            {fieldErrors.confirmPassword && <p className="text-xs text-red-600 mt-1">{fieldErrors.confirmPassword}</p>}
          </div>

          <div>
            <label htmlFor="role" className="block text-sm font-medium text-gray-700">Role</label>
            <select
              id="role"
              name="role"
              value={formData.role}
              onChange={handleChange}
              className="mt-1 input-field"
            >
              <option value="customer">Customer</option>
              <option value="owner">Owner</option>
              <option value="seller">Seller</option>
              <option value="labour">Labour</option>
            </select>
          </div>

          {error && (
            <div className="text-red-600 text-sm text-center">{error}</div>
          )}

          {success && (
            <div className="text-green-600 text-sm text-center">{success}</div>
          )}

          <div>
            <button
              type="submit"
              disabled={loading}
              className="btn-primary w-full flex justify-center"
            >
              {loading ? 'Creating account...' : 'Create Account'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default Register;
