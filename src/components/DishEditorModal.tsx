import React, { useRef, useState } from 'react';
import { Camera, Plus, Trash2, X, Clock, Sparkles } from 'lucide-react';
import { api, compressImageToDataUrl } from '../api';
import {
  DISH_CATEGORIES,
  FUN_PRICE_PRESETS,
  ILLUSTRATION_PRESETS,
  QUICK_DISH_TAGS,
  SPICE_LEVELS,
  type Dish,
  type DishCategory,
  type Ingredient,
  type SpiceLevel,
} from '../types';

interface DishEditorModalProps {
  dish?: Dish | null;
  onClose: () => void;
  onSave: (data: {
    name: string;
    category: DishCategory;
    description: string;
    imageUrl: string;
    funPrice: string;
    cookTimeMinutes: number;
    spiceLevel: SpiceLevel;
    tags: string[];
    ingredients: Ingredient[];
    available: boolean;
  }) => Promise<void>;
}

export const DishEditorModal: React.FC<DishEditorModalProps> = ({
  dish,
  onClose,
  onSave,
}) => {
  const [name, setName] = useState(dish?.name || '');
  const [category, setCategory] = useState<DishCategory>(dish?.category || '荤菜');
  const [description, setDescription] = useState(dish?.description || '');
  const [imageUrl, setImageUrl] = useState(
    dish?.imageUrl || '/images/dish-meat.webp',
  );
  const [funPrice, setFunPrice] = useState(dish?.funPrice || '❤️ 1 颗爱心');
  const [cookTimeMinutes, setCookTimeMinutes] = useState(
    dish?.cookTimeMinutes || 20,
  );
  const [spiceLevel, setSpiceLevel] = useState<SpiceLevel>(
    dish?.spiceLevel || '不辣',
  );
  const [tags, setTags] = useState<string[]>(dish?.tags || ['下饭']);
  const [ingredients, setIngredients] = useState<Ingredient[]>(
    dish?.ingredients?.length ? dish.ingredients : [{ name: '', amount: '' }],
  );
  const [available, setAvailable] = useState(dish ? dish.available : true);
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const fileRef = useRef<HTMLInputElement | null>(null);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setError('');
    try {
      const compressed = await compressImageToDataUrl(file, 640);
      const uploaded = await api.uploadDishImage(compressed);
      setImageUrl(uploaded.imageUrl);
    } catch (err) {
      setError(err instanceof Error ? err.message : '图片上传失败');
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  const toggleTag = (tag: string) => {
    if (tags.includes(tag)) {
      setTags(tags.filter((t) => t !== tag));
    } else if (tags.length < 6) {
      setTags([...tags, tag]);
    }
  };

  const updateIngredient = (
    idx: number,
    field: 'name' | 'amount',
    value: string,
  ) => {
    setIngredients((prev) =>
      prev.map((item, i) => (i === idx ? { ...item, [field]: value } : item)),
    );
  };

  const addIngredientRow = () => {
    if (ingredients.length >= 20) return;
    setIngredients((prev) => [...prev, { name: '', amount: '' }]);
  };

  const removeIngredientRow = (idx: number) => {
    setIngredients((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    const trimmedName = name.trim();
    if (!trimmedName) {
      setError('请填写菜品名称');
      return;
    }
    const cleanIngredients = ingredients
      .map((i) => ({
        name: i.name.trim().slice(0, 40),
        amount: i.amount.trim().slice(0, 30) || '适量',
      }))
      .filter((i) => i.name.length > 0);

    setSaving(true);
    try {
      await onSave({
        name: trimmedName.slice(0, 40),
        category,
        description: description.trim().slice(0, 160),
        imageUrl,
        funPrice: (funPrice.trim() || '❤️ 1 颗爱心').slice(0, 30),
        cookTimeMinutes: Math.max(1, Math.min(360, Number(cookTimeMinutes) || 15)),
        spiceLevel,
        tags: tags.slice(0, 6),
        ingredients: cleanIngredients.slice(0, 25),
        available,
      });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : '保存失败，请重试');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/45 backdrop-blur-[2px] flex items-end justify-center">
      <div className="w-full max-w-[480px] max-h-[92vh] bg-[#FFF9F0] rounded-t-3xl flex flex-col overflow-hidden shadow-2xl animate-slide-up border-t border-[#E5D3BE]">
        <div className="px-5 py-4 bg-[#FFFDF9] border-b border-[#EFE2D2] flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2">
            <span className="text-lg">🍳</span>
            <h2 className="text-base font-bold font-serif-warm text-[#3A271B]">
              {dish ? '编辑拿手菜' : '上传一道新菜'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-[#F3E9DC] text-[#6B5140] flex items-center justify-center"
            aria-label="关闭"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form
          onSubmit={handleSubmit}
          className="flex-1 overflow-y-auto px-5 py-4 space-y-4"
        >
          <div>
            <label className="block text-xs font-bold text-[#5A3E2B] mb-2">
              菜品配图（可拍实拍图保存到自己服务器，或选用手绘插画）
            </label>
            <div className="flex gap-3 items-center mb-2.5">
              <div className="w-24 h-24 rounded-2xl overflow-hidden border-2 border-[#E5D3BE] bg-[#FFF8EE] shrink-0 relative shadow-sm">
                <img
                  src={imageUrl}
                  alt="菜品预览"
                  className="w-full h-full object-cover"
                />
                {uploading && (
                  <div className="absolute inset-0 bg-black/40 text-white text-[11px] flex items-center justify-center">
                    上传中...
                  </div>
                )}
              </div>
              <div className="flex-1 space-y-2">
                <input
                  ref={fileRef}
                  type="file"
                  accept="image/*"
                  onChange={handleFileChange}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => fileRef.current?.click()}
                  className="w-full py-2.5 px-3 rounded-xl bg-[#FFFDF9] border border-[#D95B38] text-[#D95B38] text-xs font-semibold flex items-center justify-center gap-1.5 active:scale-[0.98]"
                >
                  <Camera className="w-4 h-4" />
                  <span>拍照 / 从相册上传实拍图</span>
                </button>
                <p className="text-[11px] text-[#8E7360]">
                  会自动压缩并保存到服务器本地目录
                </p>
              </div>
            </div>
            <div className="flex gap-2 overflow-x-auto no-scrollbar pb-1">
              {ILLUSTRATION_PRESETS.map((preset) => (
                <button
                  key={preset.url}
                  type="button"
                  onClick={() => setImageUrl(preset.url)}
                  className={`shrink-0 flex items-center gap-1.5 pr-2.5 pl-1 py-1 rounded-xl border text-[11px] font-medium transition ${
                    imageUrl === preset.url
                      ? 'bg-[#FDEAE2] border-[#D95B38] text-[#B83E1D]'
                      : 'bg-[#FFFDF9] border-[#E8D8C5] text-[#6E5646]'
                  }`}
                >
                  <img
                    src={preset.url}
                    alt={preset.label}
                    className="w-7 h-7 rounded-lg object-cover"
                  />
                  <span>{preset.label}</span>
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-[#5A3E2B] mb-1">
              菜品名称 *
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="比如：外婆红烧肉、酸辣土豆丝、蒜蓉粉丝虾"
              maxLength={40}
              required
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#FFFDF9] border border-[#E5D3BE] text-sm focus:outline-none focus:border-[#D95B38]"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-[#5A3E2B] mb-1.5">
              所属分类
            </label>
            <div className="flex flex-wrap gap-2">
              {DISH_CATEGORIES.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategory(cat)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition ${
                    category === cat
                      ? 'bg-[#D95B38] text-white border-[#D95B38]'
                      : 'bg-[#FFFDF9] text-[#6B5140] border-[#E5D3BE]'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-[#5A3E2B] mb-1 flex items-center gap-1">
              <Sparkles className="w-3.5 h-3.5 text-[#D95B38]" />
              <span>趣味互动标价</span>
            </label>
            <input
              type="text"
              value={funPrice}
              onChange={(e) => setFunPrice(e.target.value)}
              placeholder="例如：❤️ 1 颗爱心 / 🧹 负责洗碗"
              maxLength={30}
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#FFFDF9] border border-[#E5D3BE] text-sm focus:outline-none focus:border-[#D95B38] mb-2"
            />
            <div className="flex flex-wrap gap-1.5">
              {FUN_PRICE_PRESETS.map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => setFunPrice(preset)}
                  className={`px-2.5 py-1 rounded-full text-[11px] border ${
                    funPrice === preset
                      ? 'bg-[#FEF0DC] border-[#E89B3C] text-[#9A550A] font-semibold'
                      : 'bg-[#FFFDF9] border-[#EADAC6] text-[#7D6352]'
                  }`}
                >
                  {preset}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-[#5A3E2B] mb-1.5">
                辣度
              </label>
              <div className="grid grid-cols-2 gap-1.5">
                {SPICE_LEVELS.map((lvl) => (
                  <button
                    key={lvl}
                    type="button"
                    onClick={() => setSpiceLevel(lvl)}
                    className={`py-1.5 rounded-xl text-xs font-medium border ${
                      spiceLevel === lvl
                        ? 'bg-[#D95B38] text-white border-[#D95B38]'
                        : 'bg-[#FFFDF9] text-[#6B5140] border-[#E5D3BE]'
                    }`}
                  >
                    {lvl}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <label className="block text-xs font-bold text-[#5A3E2B] mb-1.5 flex items-center gap-1">
                <Clock className="w-3.5 h-3.5 text-[#8E7360]" />
                <span>预计耗时（分钟）</span>
              </label>
              <input
                type="number"
                min={1}
                max={360}
                value={cookTimeMinutes}
                onChange={(e) => setCookTimeMinutes(Number(e.target.value))}
                className="w-full px-3 py-2.5 rounded-xl bg-[#FFFDF9] border border-[#E5D3BE] text-sm focus:outline-none focus:border-[#D95B38]"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-[#5A3E2B] mb-1">
              大厨推荐语 / 口味简介
            </label>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="比如：慢炖入味，汤汁拌米饭能吃两碗～"
              maxLength={160}
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#FFFDF9] border border-[#E5D3BE] text-sm focus:outline-none focus:border-[#D95B38] resize-none"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-[#5A3E2B] mb-1.5">
              特色标签（最多选 6 个）
            </label>
            <div className="flex flex-wrap gap-1.5">
              {QUICK_DISH_TAGS.map((tag) => {
                const active = tags.includes(tag);
                return (
                  <button
                    key={tag}
                    type="button"
                    onClick={() => toggleTag(tag)}
                    className={`px-2.5 py-1 rounded-full text-xs border transition ${
                      active
                        ? 'bg-[#E7F4E8] border-[#4D8B55] text-[#2F6A37] font-semibold'
                        : 'bg-[#FFFDF9] border-[#E5D3BE] text-[#7D6352]'
                    }`}
                  >
                    #{tag}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="p-3.5 rounded-2xl bg-[#FFFDF9] border border-[#E8D8C5]">
            <div className="flex items-center justify-between mb-2">
              <div>
                <p className="text-xs font-bold text-[#5A3E2B]">
                  🛒 主要食材（用于自动生成买菜清单）
                </p>
                <p className="text-[11px] text-[#8E7360]">
                  家人点这道菜后会自动汇总到买菜清单里
                </p>
              </div>
              <button
                type="button"
                onClick={addIngredientRow}
                className="px-2.5 py-1 rounded-xl bg-[#FEF0DC] text-[#B86814] text-xs font-semibold flex items-center gap-1"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>加一行</span>
              </button>
            </div>
            <div className="space-y-2">
              {ingredients.map((ing, idx) => (
                <div key={idx} className="flex gap-2 items-center">
                  <input
                    type="text"
                    value={ing.name}
                    onChange={(e) => updateIngredient(idx, 'name', e.target.value)}
                    placeholder="食材名，如：五花肉"
                    maxLength={40}
                    className="flex-1 px-3 py-2 rounded-xl bg-[#FFF9F0] border border-[#E5D3BE] text-xs focus:outline-none focus:border-[#D95B38]"
                  />
                  <input
                    type="text"
                    value={ing.amount}
                    onChange={(e) => updateIngredient(idx, 'amount', e.target.value)}
                    placeholder="用量如 500g"
                    maxLength={30}
                    className="w-24 px-2.5 py-2 rounded-xl bg-[#FFF9F0] border border-[#E5D3BE] text-xs focus:outline-none focus:border-[#D95B38]"
                  />
                  {ingredients.length > 1 && (
                    <button
                      type="button"
                      onClick={() => removeIngredientRow(idx)}
                      className="p-1.5 text-[#A48874] hover:text-[#D95B38]"
                      aria-label="删除食材"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>

          <label className="flex items-center justify-between p-3.5 rounded-2xl bg-[#FFFDF9] border border-[#E8D8C5] cursor-pointer">
            <div>
              <p className="text-xs font-bold text-[#3A271B]">今日可点状态</p>
              <p className="text-[11px] text-[#8E7360]">
                关闭后会显示「今日售罄/缺食材」，家人暂不可点
              </p>
            </div>
            <input
              type="checkbox"
              checked={available}
              onChange={(e) => setAvailable(e.target.checked)}
              className="w-5 h-5 accent-[#4D8B55]"
            />
          </label>

          {error && (
            <div className="p-3 rounded-xl bg-[#FEF0EC] border border-[#F2B8A6] text-xs text-[#A32F12]">
              {error}
            </div>
          )}

          <div className="pb-4">
            <button
              type="submit"
              disabled={saving || uploading}
              className="w-full py-3.5 rounded-2xl bg-[#D95B38] hover:bg-[#C24B29] text-white font-bold text-sm shadow-md shadow-[#D95B38]/25 disabled:opacity-60"
            >
              {saving ? '正在保存菜谱...' : dish ? '保存修改' : '发布到小罗私房菜'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
