from functools import partial
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
from threading import Thread
from pathlib import Path
from playwright.sync_api import sync_playwright,expect
import os,json
base=os.getenv('PRAKTIKA_TEST_URL')
if not base:
 class Quiet(SimpleHTTPRequestHandler):
  def log_message(self,*a): pass
 srv=ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=os.getcwd()))
 Thread(target=srv.serve_forever,daemon=True).start()
 base=f'http://127.0.0.1:{srv.server_port}/'
url='http://192.168.1.10:8080/report'
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.getenv('CHROMIUM_BIN') or None)
 for width in (1440,390,320):
  ctx=b.new_context(viewport={'width':width,'height':900},color_scheme='dark',accept_downloads=True)
  p=ctx.new_page()
  errors=[];blocked=[]
  p.on('pageerror',lambda e: errors.append(str(e)))
  p.on('request',lambda r: blocked.append(r.url) if '192.168.1.10' in r.url else None)
  p.goto(base)
  def tool(name,title=None):
   p.locator('#tool-nav a[href="#'+name+'"]').click()
   expect(p.locator('#tool-nav a[aria-current=page]')).to_have_attribute('href','#'+name)
   assert p.evaluate('document.documentElement.scrollWidth <= innerWidth'),(width,name)
   if title:expect(p.locator('h1')).to_have_text(title)
  def select_ticket(name):
   tool('helpdesk');p.locator('[data-ticket="'+name+'"]').first.click()
   expect(p.locator('[data-ticket="'+name+'"]').first).to_have_attribute('aria-pressed','true')
  def try_url(addr=url,actor='operator',status=None):
   tool('browser');p.get_by_label('Адрес страницы').fill(addr);p.get_by_label('От чьего имени проверяем').select_option(actor)
   p.locator('#browser-form').get_by_role('button',name='Открыть').click()
   if status is not None:expect(p.locator('.page-response')).to_contain_text('HTTP '+str(status))
   else:expect(p.locator('.page-response')).to_contain_text('Нет HTTP-ответа')
  def close(reply,ok=True):
   tool('helpdesk');p.get_by_label('Ответ сотруднику').fill(reply);p.get_by_role('button',name='Ответить и закрыть').click()
   if ok:expect(p.locator('.ticket-header .tag')).to_have_text('Закрыто')
   else:expect(p.locator('.sim-notice')).to_be_visible()
  def terminal(text,out):
   tool('shell');p.get_by_label('Команда терминала').fill(text);p.get_by_role('button',name='Выполнить').click()
   expect(p.locator('#terminal-output')).to_contain_text(out)
  def file_edit(path,value):
   tool('files');p.locator('[data-file="'+path+'"]').click()
   p.get_by_label('Содержимое файла').fill(value);p.get_by_role('button',name='Сохранить файл').click()
  def replace_file(path,old,new):
   tool('files');p.locator('[data-file="'+path+'"]').click()
   current=p.get_by_label('Содержимое файла').input_value();assert old in current
   p.get_by_label('Содержимое файла').fill(current.replace(old,new));p.get_by_role('button',name='Сохранить файл').click()
  def control(unit,act):
   tool('servers');p.locator('[data-unit="'+unit+'"][data-control="'+act+'"]').click()
  expect(p.locator('.ticket-header')).to_contain_text('Не открывается ежедневный отчёт')
  assert '/report' not in p.locator('.ticket-message').inner_text()
  assert p.evaluate('document.documentElement.scrollWidth <= innerWidth')
  if width==1440 and os.getenv('PRAKTIKA_TEST_SCREENSHOTS'):p.screenshot(path='praktika-sim-helpdesk.png',full_page=True)
  p.get_by_role('button',name='Скриншот браузера').click()
  expect(p.get_by_role('dialog')).to_be_visible()
  expect(p.locator('.attachment-preview figcaption')).to_contain_text('/status')
  p.get_by_role('button',name='Открыть этот адрес в учебном браузере').click()
  expect(p.get_by_label('Адрес страницы')).to_have_value('http://192.168.1.10:8080/status')
  p.locator('#browser-form').get_by_role('button',name='Открыть').click()
  expect(p.locator('.page-response')).to_contain_text('HTTP 404')
  close('Ссылка '+url,False)
  tool('docs')
  p.get_by_label('Поиск по документам').fill('отчёт')
  p.get_by_role('button',name='Список сервисов компании').click()
  expect(p.locator('.doc-article')).to_contain_text(url)
  if width==1440 and os.getenv('PRAKTIKA_TEST_SCREENSHOTS'):p.screenshot(path='praktika-sim-docs.png',full_page=True)
  try_url(status=200)
  close('Мария, вот рабочая ссылка: '+url)
  expect(p.get_by_role('heading',name='Почему получилось')).to_be_visible()
  p.reload();expect(p.locator('.ticket-header .tag')).to_have_text('Закрыто')
  if width==1440:
   select_ticket('service-down')
   try_url()
   terminal('systemctl status report.service','stopped')
   terminal('systemctl start report.service','запущен')
   tool('servers');expect(p.locator('.service-card').first).to_contain_text('Работает')
   terminal('curl -i '+url,'HTTP/1.1 200')
   tool('logs');expect(p.locator('#log-lines')).to_contain_text('curl')
   close('Поднял сервис и проверил страницу отчёта.')
   select_ticket('reader-access');try_url(actor='anna',status=403)
   file_edit('/etc/report/access.json','{"anna":"viewer"}')
   try_url(actor='anna',status=403)
   control('report','restart')
   try_url(actor='anna',status=200);expect(p.locator('.page-response')).to_contain_text('Права: просмотр.')
   close('Проверил: просмотр открыт, прав редактирования нет.')
   select_ticket('wrong-port');try_url()
   terminal('ss -ltn',':8081')
   replace_file('/etc/report/report.conf','8081','8080')
   control('report','restart');try_url(status=200)
   close('Исправил слушающий порт и проверил ссылку портала.')
   select_ticket('wrong-filter');try_url(status=200)
   expect(p.locator('.page-response')).to_contain_text('A-18')
   tool('editor');p.get_by_role('button',name='Сохранить и проверить').click()
   expect(p.locator('.test-report')).to_contain_text('не прошло')
   p.get_by_label('Код программы').fill('def report(rows):\n    return [row["id"] for row in rows if row["status"] == "active"]')
   p.get_by_role('button',name='Сохранить и проверить').click()
   expect(p.locator('.test-report')).not_to_contain_text('не прошло')
   try_url(status=200);expect(p.locator('.page-response')).not_to_contain_text('A-18')
   close('Отбор исправлен, все четыре теста прошли.')
   select_ticket('double-fault');try_url(status=503)
   control('database','start');try_url(status=503)
   replace_file('/etc/report/report.conf','archive-db','database')
   control('report','restart');try_url(status=200)
   close('Запустил базу, исправил её имя в приложении и проверил отчёт.')
   select_ticket('audit-drift')
   try_url(actor='guest',status=200)
   replace_file('/etc/report/report.conf','network=all','network=internal')
   file_edit('/etc/report/access.json','{"anna":"viewer"}')
   control('report','restart');try_url(actor='anna',status=200)
   close('Проверил пока только Анну.',False)
   try_url(actor='guest',status=403)
   close('Анна читает, редактирование не разрешено, из гостевой сети доступ заблокирован.')
   expect(p.get_by_text('7 из 7 закрыто',exact=True)).to_be_visible()
   p.reload();expect(p.get_by_text('7 из 7 закрыто',exact=True)).to_be_visible()
   p.goto(base+'learn.html');expect(p.locator('h1')).to_have_text('Моё обучение')
  assert not blocked and not errors,(blocked,errors)
  ctx.close();print(f'PASS {width}px: '+('7 заявок, все панели, восстановление состояния, архив' if width==1440 else 'вложения, документация, браузер, закрытие и возврат'))
