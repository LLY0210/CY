"""Refresh the variable headline subset. Development only (fonttools + brotli)."""
from pathlib import Path
import re
import sys
from fontTools import subset
from fontTools.ttLib import TTFont

base = Path(__file__).resolve().parents[1]
src = Path(sys.argv[1]) if len(sys.argv)>1 else Path('C:/Windows/Fonts/NotoSerifSC-VF.ttf')
extra = '104光年陈瑶关于她白开水就是我的特点那邀请你一起走进认识遇见首页主演演员影视作品音乐夏日来信档案收藏记录光影时年历月日综艺舞台晚会品牌代言奖项誉荣粉丝风乘得语星河回响现场打开写真生活所有角色幸福大王成片珍藏镜头里的她黄昏与暖阳穿过季节封面相册聆听今日行程生日爱你陈长扶瑶而上伴你时刻风景公演合作站台心动致姓名查看全部日记倒放留给亲爱的一封信虚构故事来往第一次无心法师小丁猫红衣绮罗再见夏天图鉴拍摄中待播新剧未官宣'
texts = [extra]
for pattern in ('index.html','src/*.js','data/archive.js','src/*.css'):
    for path in base.glob(pattern):
        texts.append(path.read_text(encoding='utf-8'))
chars = sorted(set(re.findall(r'[\u3000-\u303f\u3400-\u9fff\uff01-\uffef]', ''.join(texts))))
font = TTFont(src)
opt = subset.Options()
opt.layout_features = []
opt.name_IDs = [0,1,2,3,4,5,6,13,14,16,17]
subsetter = subset.Subsetter(options=opt)
subsetter.populate(text=''.join(chars))
subsetter.subset(font)
font.flavor = 'woff2'
out = base/'assets/type/serif.woff2'
font.save(out)
print(len(chars),'headline characters,',out.stat().st_size,'bytes')
