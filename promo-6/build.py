#!/usr/bin/env python3
"""Собирает promo-6/index.html из template.html.

Тексты и переписки берутся дословно из лендинга, чтобы не перепечатывать их руками:
    python3 build.py [путь к index.html лендинга]
"""
import os, re, sys

HERE = os.path.dirname(os.path.abspath(__file__))
SRC_PATH = sys.argv[1] if len(sys.argv) > 1 else os.path.expanduser('~/Downloads/lia-sales/landing-vq/vq/index.html')
SRC = open(SRC_PATH, encoding='utf-8').read()


def outer(pat, n=0, src=SRC):
    """Весь элемент (с вложенными), открывающий тег которого подходит под pat; n — какой по счёту."""
    m = list(re.finditer(pat, src))[n]
    tag = re.match(r'<(\w+)', m.group(0)).group(1)
    depth = 0
    for t in re.finditer(r'<(/?)%s\b[^>]*>' % tag, src[m.start():]):
        depth += -1 if t.group(1) else 1
        if depth == 0:
            return src[m.start():m.start() + t.end()]
    raise ValueError(pat)


def inner(pat, n=0, src=SRC):
    o = outer(pat, n, src)
    return o[o.index('>') + 1:o.rindex('<')].strip()


def sec(marker):
    return outer(r'<section[^>]*%s' % marker)


def clean(html):
    html = re.sub(r'<br class="m-br">\s*', ' ', html)
    html = re.sub(r' (data-chat(="[^"]*")?|data-scrub|data-in|style="--[in]:\d+")', '', html)
    return html


P, W, B, C = sec('id="primery"'), sec('id="pochemu"'), sec('id="boli"'), sec('id="chto"')
PK, X, K, WHO = sec('class="sec peak"'), sec('id="ekspertiza"'), sec('id="komu"'), sec('id="kto"')
KAK, ST, U, Z, V = sec('id="kak"'), sec('class="sec steps-sec"'), sec('id="uchitsya"'), sec('id="zayavka"'), sec('id="voprosy"')

R = {}
i0 = SRC.index('<symbol id="logo"')
R['SYMBOLS'] = outer(r'<svg', 0, SRC[SRC.rindex('<svg', 0, i0):])
R['STAR_D'] = re.findall(r'<path d="([^"]+)"', outer(r'<symbol id="logo"'))[-1]
for name, href in re.findall(r'data-bot="(\w+)"[^>]*?href="([^"]+)"', SRC):
    R.setdefault('TG_' + name, href)

for key, s in [('primery', P), ('pochemu', W), ('boli', B), ('chto', C), ('ekspertiza', X), ('kto', WHO), ('kak', KAK), ('uchitsya', U), ('zayavka', Z), ('voprosy', V)]:
    R['H_' + key] = inner(r'<h2', 0, s)

# 02 примеры
R['DEMO'] = outer(r'<div class="chat demo"', 0, P)
BGS = ['arc', 'green-wave', 'orange', 'beam-r', 'red-wave', 'sand']
cards, navs = [], []
for i in range(6):
    cap = inner(r'<span class="h3"', i, P)
    chat = outer(r'<div class="chat" data-chat="manual"', i, P)
    cards.append(f'<article class="case g bg-{BGS[i]}" data-case="{i}">{chat}</article>')
    navs.append(f'<li data-case="{i}"><span class="mono">0{i + 1}</span><b class="t">{cap}</b></li>')
R['EX_CARDS'] = '\n'.join(cards)
R['EX_NAV'] = '\n'.join(navs)

# 03 почему
for i in (0, 1):
    txt = outer(r'<div class="why-txt"', i, W)
    R[f'WHY{i + 1}_H'] = re.sub(r'</?span[^>]*>', '', inner(r'<button[^>]*class="why-h"', 0, txt))
    R[f'WHY{i + 1}_P'] = ''.join(re.findall(r'<p>.*?</p>', txt, re.S))
R['QS'] = outer(r'<ul class="qs"', 0, W)
R['WHY2_CHAT'] = outer(r'<div class="chat" data-chat>', 0, W)

# 04 боли
R['BOLI_LEAD'] = inner(r'<p class="lead"', 0, B)
R['CHAIN'] = outer(r'<ol class="chain', 0, B).replace(' data-chain', '')
R['PAINS'] = ''.join(f'<li class="pain"><p>{t}</p></li>' for t in re.findall(r'<li class="pain"><p>(.*?)</p></li>', B, re.S))
R['SCRUB1'], R['SCRUB2'] = re.findall(r'<p class="scrub" data-scrub>(.*?)</p>', B, re.S)

# 05 что изменится
R['BEN'] = ''.join(f'<div class="ben-col"><p class="mono ben-k">{h}</p>{ul}</div>' for h, ul in re.findall(r'<div class="ben-col[^"]*">\s*<h3>(.*?)</h3>\s*(<ul>.*?</ul>)', C, re.S))
R['SEE_DASH'] = outer(r'<ul class="dash"', 0, C)

# 06 кульминация
R['PEAK'] = re.search(r'<p class="scrub" data-scrub>(.*?)</p>', PK, re.S).group(1)

# 07 экспертиза
R['XP_LIST'] = inner(r'<div class="xp-list"', 0, X)
R['TIPS'] = outer(r'<div class="tips"', 0, X)

# 08 кому
R['FIT_A'], R['FIT_B'] = inner(r'<div class="fit-col"', 0, K), inner(r'<div class="fit-col"', 1, K)
R['FIT_FOOT'] = inner(r'<p class="fit-foot"', 0, K)

# 09 кто мы
R['KTO_CAP'] = inner(r'<p class="duo-cap mono"', 0, WHO)
R['LETTER'] = outer(r'<article class="letter"', 0, WHO)

# 10 схема
R['KAK_LEAD'] = inner(r'<p class="lead"', 0, KAK)
R['KAK_RULE'] = inner(r'<p class="rule"', 0, KAK)

# 11 шаги
nav = re.findall(r'<a href="#shag-\d"><span class="mono">(\d)</span><b>(.*?)</b><span>(.*?)</span></a>', ST)
R['ST_NAV'] = ''.join(f'<a href="#shagi" data-st="{int(n) - 1}"><span class="mono">0{n}</span><b>{b}</b><span>{t}</span></a>' for n, b, t in nav)
items = []
SB = ['beam', 'green-glow', 'bend-r', 'ember', 'arc-r']
for i in range(5):
    txt = outer(r'<div class="step-txt"', i, ST)
    top = inner(r'<p class="stage-top mono"', i, ST)
    chat = outer(r'<div class="chat" data-chat>', i, ST).replace('<div class="chat"', '<div class="chat" data-nochat', 1)
    items.append(f'<article class="st-item" data-st="{i}">{txt}<div class="st-chat g bg-{SB[i]}"><p class="mono st-top">{top}</p>{chat}</div></article>')
R['ST_ITEMS'] = '\n'.join(items)

# 12 учится
for i in (0, 1):
    txt = outer(r'<div class="why-txt"', i, U)
    R[f'LRN{i + 1}_H'] = inner(r'<button[^>]*class="why-h"', 0, txt)
    R[f'LRN{i + 1}_P'] = ''.join(re.findall(r'<p>.*?</p>', txt, re.S))
R['CYCLE'] = outer(r'<ol class="cycle"', 0, U)
R['PROFILE'] = outer(r'<div class="profile"', 0, U)

# 13 заявка
R['CTA_LEAD'] = inner(r'<p class="lead"', 0, Z)
R['CTA_STEPS'] = outer(r'<ol class="cta-steps"', 0, Z)
R['CTA_NOTE'] = re.search(r'<div class="cta-foot">.*?<p>(.*?)</p>', Z, re.S).group(1)

# 14 вопросы
R['FAQS'] = '\n'.join(outer(r'<div class="faq">', i, V) for i in range(len(re.findall(r'<div class="faq">', V))))

html = open(os.path.join(HERE, 'template.html'), encoding='utf-8').read()
for k, v in R.items():
    v = clean(v) if k not in ('SYMBOLS', 'STAR_D') and not k.startswith('TG_') else v
    html = html.replace('{{' + k + '}}', v)
left = re.findall(r'\{\{\w+\}\}', html)
if left:
    sys.exit('не заполнено: ' + ', '.join(sorted(set(left))))
open(os.path.join(HERE, 'index.html'), 'w', encoding='utf-8').write(html)
print('ok: index.html, %d КБ, вопросов %d, шагов %d' % (len(html) // 1024, R['FAQS'].count('class="faq"'), len(items)))
