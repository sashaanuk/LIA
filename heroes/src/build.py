#!/usr/bin/env python3
"""Собирает 8 вариантов первого экрана: python3 src/build.py. Тексты — слово в слово с лендинга."""
import pathlib,re
S=pathlib.Path(__file__).parent; O=S.parent
LOGO=(S/'logo.svg.txt').read_text()
NAMES=['Линза','Сутки','Полосы','Буквы','Планета','Мозаика','Поток','Символы']
LAND='../brandbook-3/vq/'
BOT='https://t.me/lia_ai_team_bot?start=site_hero'
P={
'BIG':'<span class="big"><b>AI-администратор</b></span>',
'SM':'<span class="sm in" style="--d:2">для&nbsp;студий лазерной эпиляции на&nbsp;YCLIENTS</span>',
'SUB':'<p class="sub in" style="--d:4">Опыт лидеров ниши. Голос&nbsp;вашего&nbsp;бренда.</p>',
'LEAD':'<p class="lead in" style="--d:5">LIA помогали создавать предприниматели из&nbsp;сферы лазерной эпиляции&nbsp;— она обучена на&nbsp;их&nbsp;опыте.</p>',
'BTN':f'<a class="btn" target="_blank" rel="noopener" href="{BOT}">Подключить бизнес</a>',
'MORE':f'<a class="more" href="{LAND}#primery"><span class="f">Посмотрите примеры реальных переписок</span><span class="s">Примеры переписок</span></a>',
'CV':'<canvas aria-hidden="true"></canvas>',
'Q':'Кто ответит моим гостям в&nbsp;нерабочее время?',
'A':'Здравствуйте! Меня зовут LIA, я&nbsp;отвечу даже на&nbsp;нестандартные вопросы гостя и&nbsp;доведу его до&nbsp;записи!',
}
P['ACT']=f'<div class="act in" style="--d:6">{P["BTN"]}{P["MORE"]}</div>'
P['H1']=f'<h1>{P["BIG"]}{P["SM"]}</h1>'
P['DLG']=f'<div class="dlg in" style="--d:9"><p class="who r">Владелец студии</p><p class="msg g">{P["Q"]}</p><p class="who">LIA, 23:47</p><p class="msg l">{P["A"]}</p></div>'
HDR=f'''<header class="hdr"><a href="{LAND}" aria-label="LIA"><svg viewBox="60 14 414 276" fill="currentColor" aria-hidden="true"><use href="#logo"/></svg></a>
<nav aria-label="Разделы"><a href="{LAND}#primery">Примеры</a><a href="{LAND}#kak">Как работает</a><a href="{LAND}#kto">Кто мы</a><a href="{LAND}#voprosy">Вопросы</a></nav>
<a class="btn" target="_blank" rel="noopener" href="{BOT}">Оставить заявку</a></header>'''
HEAD='''<!doctype html><html lang="ru"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,nofollow">
<script>document.documentElement.classList.add('js')</script><title>%s</title><link rel="icon" href="favicon.svg"><link rel="preload" href="fonts/Raleway.woff2" as="font" type="font/woff2" crossorigin><link rel="stylesheet" href="base.css">'''
def page(src,out,title,bar,name):
    t=re.sub(r'\{\{(\w+)\}\}',lambda m:HDR if m[1]=='HDR' else P[m[1]],(S/src).read_text())
    css,body,js=t.split('<!--=-->')
    (O/out).write_text(HEAD%title+f'<style>{css}</style></head><body><svg width="0" height="0" style="position:absolute" aria-hidden="true">{LOGO}</svg>\n{body}\n<nav class="bar" aria-label="Варианты">{bar}<b>{name}</b><a class="all" href="./">Все варианты</a></nav>\n<script src="base.js"></script>\n<script>{js}</script></body></html>\n')
for i,n in enumerate(NAMES,1):
    page(f'{i}.html',f'{i}.html',f'LIA · первый экран {i}: {n}',''.join(f'<a href="{k}.html"{" aria-current=page" if k==i else ""}>{k}</a>' for k in range(1,9)),n)
page('planet.html','planet.html','LIA · Планета в разных цветах',''.join(f'<a class="sw" href="#{k}"><i></i></a>' for k in range(1,9)),'')
print('ok')
