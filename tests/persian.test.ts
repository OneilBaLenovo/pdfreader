import { describe,it } from 'node:test';
import assert from 'node:assert/strict';
import { formatBytes,formatDate } from '@/lib/utils';
import { locationLabel,persianNumber } from '@/lib/persian';
describe('Persian interface formatting',()=>{
 it('formats numbers and file sizes in Persian',()=>{
  assert.equal(persianNumber(12),'۱۲');
  assert.equal(formatBytes(0),'۰ بایت');
  assert.equal(formatBytes(1024),'۱ کیلوبایت');
  assert.equal(formatBytes(1024*1024),'۱ مگابایت');
 });
 it('uses the Persian calendar for displayed dates',()=>{
  assert.match(formatDate(Date.UTC(2024,6,1)),/۱۴۰۳/);
 });
 it('localizes existing saved reader labels without modifying locations',()=>{
  assert.equal(locationLabel('Page 2 of 10'),'صفحهٔ ۲ از ۱۰');
  assert.equal(locationLabel('Slide 3 of 12'),'اسلاید ۳ از ۱۲');
  assert.equal(locationLabel('Chapter page 2 of 8'),'صفحهٔ ۲ از ۸ در فصل');
  assert.equal(locationLabel('Sheet: Budget'),'برگه: Budget');
  assert.equal(locationLabel('Image'),'تصویر');
  assert.equal(locationLabel(undefined),'');
 });
 it('preserves user-defined names and Persian text',()=>{
  assert.equal(locationLabel('گزارش مالی'),'گزارش مالی');
  assert.equal(locationLabel('My own chapter'),'My own chapter');
 });
});
