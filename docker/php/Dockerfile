FROM php:8.4-fpm-alpine

# 安裝系統套件與 PHP 擴充功能 (使用 mlocati 安裝器)
COPY --from=mlocati/php-extension-installer /usr/bin/install-php-extensions /usr/local/bin/
RUN install-php-extensions pdo_mysql mbstring exif pcntl bcmath gd xml zip intl

# 安裝 Composer
COPY --from=composer:2 /usr/bin/composer /usr/bin/composer

WORKDIR /var/www/html