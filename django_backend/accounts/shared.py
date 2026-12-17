"""Adapter for the existing Supabase users table. No DDL on production."""
import hashlib
import hmac
import uuid

from django.contrib.auth.models import AbstractBaseUser
from django.db import models

from .models import UserManager


def jwt_uid():
    return 'jwt:' + str(uuid.uuid4())


class PasswordAccounts(UserManager):
    def get_queryset(self):
        return super().get_queryset().filter(auth_provider='jwt')


class User(AbstractBaseUser):
    last_login = None
    is_staff = False
    name = models.CharField(max_length=150)
    email = models.EmailField(unique=True)
    uid = models.TextField(unique=True, default=jwt_uid)
    auth_provider = models.TextField(default='jwt')
    password = models.TextField(db_column='password_hash', null=True)
    created_at = models.DateTimeField(auto_now_add=True)
    USERNAME_FIELD = 'email'
    REQUIRED_FIELDS = ['name']
    objects = PasswordAccounts()
    identities = models.Manager()

    class Meta:
        managed = False
        db_table = 'users'

    def check_password(self, raw_password):
        if not self.password:
            return False
        if self.password.startswith('scrypt$') and self.password.count('$') == 2:
            _, salt, expected = self.password.split('$')
            actual = hashlib.scrypt(raw_password.encode(), salt=salt.encode(),
                                    n=16384, r=8, p=1, dklen=64)
            return hmac.compare_digest(actual.hex(), expected)
        return super().check_password(raw_password)
