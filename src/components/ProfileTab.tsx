import React, { useState } from 'react';
import {
  ChefHat,
  Edit3,
  KeyRound,
  LogOut,
  Plus,
  Save,
  ShieldCheck,
  Store,
  Trash2,
  Users,
} from 'lucide-react';
import {
  AVATAR_OPTIONS,
  QUICK_DISLIKES,
  SPICE_LEVELS,
  type Dish,
  type KitchenSettings,
  type MemberProfile,
  type SpiceLevel,
} from '../types';

interface ProfileTabProps {
  member: MemberProfile;
  members: MemberProfile[];
  settings: KitchenSettings | null;
  dishes: Dish[];
  onSaveProfile: (patch: {
    nickname: string;
    avatar: string;
    spiceLevel: SpiceLevel;
    dislikes: string[];
    allergies: string;
    favoriteNote: string;
  }) => Promise<void>;
  onSaveSettings: (patch: {
    kitchenName: string;
    announcement: string;
  }) => Promise<void>;
  onToggleMemberChef: (target: MemberProfile) => Promise<void>;
  onResetMemberPassword: (target: MemberProfile) => Promise<void>;
  onOpenAddDish: () => void;
  onEditDish: (dish: Dish) => void;
  onToggleDishAvailable: (dish: Dish) => Promise<void>;
  onDeleteDish: (dish: Dish) => Promise<void>;
  onSignOut: () => Promise<void>;
}

export const ProfileTab: React.FC<ProfileTabProps> = ({
  member,
  members,
  settings,
  dishes,
  onSaveProfile,
  onSaveSettings,
  onToggleMemberChef,
  onResetMemberPassword,
  onOpenAddDish,
  onEditDish,
  onToggleDishAvailable,
  onDeleteDish,
  onSignOut,
}) => {
  const isChef = member.role === 'chef';
  const [nickname, setNickname] = useState(member.nickname);
  const [avatar, setAvatar] = useState(member.avatar);
  const [spiceLevel, setSpiceLevel] = useState<SpiceLevel>(member.spiceLevel);
  const [dislikes, setDislikes] = useState<string[]>(member.dislikes || []);
  const [customDislike, setCustomDislike] = useState('');
  const [allergies, setAllergies] = useState(member.allergies || '');
  const [favoriteNote, setFavoriteNote] = useState(member.favoriteNote || '');
  const [savingProfile, setSavingProfile] = useState(false);

  const [kitchenName, setKitchenName] = useState(
    settings?.kitchenName || '小罗私房菜',
  );
  const [announcement, setAnnouncement] = useState(
    settings?.announcement || '',
  );
  const [savingSettings, setSavingSettings] = useState(false);

  const toggleDislike = (item: string) => {
    if (dislikes.includes(item)) {
      setDislikes(dislikes.filter((d) => d !== item));
    } else if (dislikes.length < 15) {
      setDislikes([...dislikes, item]);
    }
  };

  const addCustomDislike = () => {
    const val = customDislike.trim().slice(0, 16);
    if (!val || dislikes.includes(val) || dislikes.length >= 15) return;
    setDislikes([...dislikes, val]);
    setCustomDislike('');
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      await onSaveProfile({
        nickname: (nickname.trim() || member.username).slice(0, 30),
        avatar,
        spiceLevel,
        dislikes,
        allergies: allergies.trim().slice(0, 120),
        favoriteNote: favoriteNote.trim().slice(0, 160),
      });
    } finally {
      setSavingProfile(false);
    }
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingSettings(true);
    try {
      await onSaveSettings({
        kitchenName: (kitchenName.trim() || '小罗私房菜').slice(0, 40),
        announcement: announcement.trim().slice(0, 160),
      });
    } finally {
      setSavingSettings(false);
    }
  };

  return (
    <div className="px-4 pt-4 pb-28 space-y-5">
      <div className="hand-card rounded-3xl p-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-13 h-13 rounded-2xl bg-[#FEF0DC] border border-[#E8C89E] text-3xl flex items-center justify-center">
            {member.avatar}
          </div>
          <div>
            <div className="flex items-center gap-1.5">
              <h1 className="text-base font-bold text-[#3A271B]">
                {member.nickname}
              </h1>
              <span
                className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                  isChef
                    ? 'bg-[#D95B38] text-white'
                    : 'bg-[#EEF7EF] text-[#2F6A37]'
                }`}
              >
                {isChef ? '👨‍🍳 本店大厨' : '🍽️ 家庭食客'}
              </span>
            </div>
            <p className="text-xs text-[#8E7360] mt-0.5">
              账号：{member.username}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onSignOut}
          className="px-3 py-2 rounded-xl bg-[#F3E9DC] text-[#6B5140] text-xs font-semibold flex items-center gap-1"
        >
          <LogOut className="w-3.5 h-3.5" />
          <span>退出</span>
        </button>
      </div>

      {isChef && (
        <section className="hand-card rounded-3xl p-4 space-y-4 border-[#E5BEA3]">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <ChefHat className="w-5 h-5 text-[#D95B38]" />
              <div>
                <h2 className="text-sm font-bold text-[#3A271B]">
                  大厨菜谱工作台（{dishes.length} 道菜）
                </h2>
                <p className="text-[11px] text-[#8E7360]">
                  随时上传拿手菜、换实拍图或一键标记今日售罄
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onOpenAddDish}
              className="px-3 py-2 rounded-xl bg-[#D95B38] text-white text-xs font-bold flex items-center gap-1 shadow-sm active:scale-95"
            >
              <Plus className="w-4 h-4" />
              <span>上传新菜</span>
            </button>
          </div>

          {dishes.length === 0 ? (
            <div className="p-4 rounded-2xl bg-[#FFF9F0] border border-dashed border-[#DFC7AC] text-center text-xs text-[#8E7360]">
              还没有上传任何菜品，点右上角「上传新菜」开始录入吧！
            </div>
          ) : (
            <div className="space-y-2 max-h-[320px] overflow-y-auto pr-0.5">
              {dishes.map((dish) => (
                <div
                  key={dish.id}
                  className="flex items-center gap-2.5 p-2 rounded-2xl bg-[#FFF9F0] border border-[#EFE2D2]"
                >
                  <img
                    src={dish.imageUrl}
                    alt={dish.name}
                    className="w-11 h-11 rounded-xl object-cover shrink-0 border border-[#E5D3BE]"
                  />
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-bold text-[#3A271B] truncate">
                      {dish.name}
                    </p>
                    <p className="text-[10px] text-[#8E7360] truncate">
                      {dish.category} · {dish.funPrice}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onToggleDishAvailable(dish)}
                    className={`px-2 py-1 rounded-lg text-[10px] font-bold shrink-0 ${
                      dish.available
                        ? 'bg-[#E4F5E6] text-[#2E7437]'
                        : 'bg-[#EFEAE5] text-[#8C7B70]'
                    }`}
                  >
                    {dish.available ? '可点' : '已售罄'}
                  </button>
                  <button
                    type="button"
                    onClick={() => onEditDish(dish)}
                    className="p-1.5 text-[#7D6352] hover:text-[#D95B38]"
                    aria-label="编辑菜品"
                  >
                    <Edit3 className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteDish(dish)}
                    className="p-1.5 text-[#B49B86] hover:text-[#D95B38]"
                    aria-label="删除菜品"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          )}

          <form
            onSubmit={handleSaveSettings}
            className="pt-3 border-t border-[#EFE2D2] space-y-2.5"
          >
            <p className="text-xs font-bold text-[#5A3E2B] flex items-center gap-1.5">
              <Store className="w-3.5 h-3.5 text-[#D95B38]" />
              <span>小馆招牌与今日公告</span>
            </p>
            <input
              type="text"
              value={kitchenName}
              onChange={(e) => setKitchenName(e.target.value)}
              maxLength={40}
              placeholder="小馆名称"
              className="w-full px-3 py-2 rounded-xl bg-[#FFF9F0] border border-[#E5D3BE] text-xs"
            />
            <input
              type="text"
              value={announcement}
              onChange={(e) => setAnnouncement(e.target.value)}
              maxLength={160}
              placeholder="今日大厨公告，如：今晚炖了排骨汤～"
              className="w-full px-3 py-2 rounded-xl bg-[#FFF9F0] border border-[#E5D3BE] text-xs"
            />
            <button
              type="submit"
              disabled={savingSettings}
              className="px-4 py-2 rounded-xl bg-[#3A271B] text-white text-xs font-bold"
            >
              {savingSettings ? '保存中...' : '保存小馆设置'}
            </button>
          </form>
        </section>
      )}

      <form onSubmit={handleSaveProfile} className="hand-card rounded-3xl p-4 space-y-4">
        <div>
          <h2 className="text-sm font-bold text-[#3A271B]">
            😋 我的家庭口味档案
          </h2>
          <p className="text-[11px] text-[#8E7360] mt-0.5">
            每次点单时会自动带给罗大厨，再也不用重复嘱咐忌口啦
          </p>
        </div>

        <div>
          <label className="block text-xs font-bold text-[#5A3E2B] mb-1">
            家庭称呼
          </label>
          <input
            type="text"
            value={nickname}
            onChange={(e) => setNickname(e.target.value)}
            maxLength={30}
            className="w-full px-3 py-2.5 rounded-xl bg-[#FFF9F0] border border-[#E5D3BE] text-sm"
          />
        </div>

        <div>
          <label className="block text-xs font-bold text-[#5A3E2B] mb-1.5">
            头像
          </label>
          <div className="flex flex-wrap gap-1.5">
            {AVATAR_OPTIONS.map((e) => (
              <button
                key={e}
                type="button"
                onClick={() => setAvatar(e)}
                className={`w-9 h-9 rounded-xl text-lg flex items-center justify-center border ${
                  avatar === e
                    ? 'bg-[#FDEAE2] border-[#D95B38]'
                    : 'bg-[#FFF9F0] border-[#EADAC6]'
                }`}
              >
                {e}
              </button>
            ))}
          </div>
        </div>

        <div>
          <label className="block text-xs font-bold text-[#5A3E2B] mb-1.5">
            吃辣偏好
          </label>
          <div className="grid grid-cols-4 gap-2">
            {SPICE_LEVELS.map((lvl) => (
              <button
                key={lvl}
                type="button"
                onClick={() => setSpiceLevel(lvl)}
                className={`py-2 rounded-xl text-xs font-semibold border ${
                  spiceLevel === lvl
                    ? 'bg-[#D95B38] text-white border-[#D95B38]'
                    : 'bg-[#FFF9F0] text-[#6B5140] border-[#E5D3BE]'
                }`}
              >
                {lvl}
              </button>
            ))}
          </div>
        </div>

        <div>
          <label className="block text-xs font-bold text-[#5A3E2B] mb-1.5">
            忌口 / 饮食偏好（点击选中）
          </label>
          <div className="flex flex-wrap gap-1.5 mb-2">
            {QUICK_DISLIKES.map((item) => {
              const active = dislikes.includes(item);
              return (
                <button
                  key={item}
                  type="button"
                  onClick={() => toggleDislike(item)}
                  className={`px-2.5 py-1 rounded-full text-xs border transition ${
                    active
                      ? 'bg-[#FDEAE2] border-[#D95B38] text-[#B83E1D] font-bold'
                      : 'bg-[#FFF9F0] border-[#E5D3BE] text-[#7D6352]'
                  }`}
                >
                  {active ? '✕ ' : ''}
                  {item}
                </button>
              );
            })}
            {dislikes
              .filter((d) => !QUICK_DISLIKES.includes(d))
              .map((custom) => (
                <button
                  key={custom}
                  type="button"
                  onClick={() => toggleDislike(custom)}
                  className="px-2.5 py-1 rounded-full text-xs border bg-[#FDEAE2] border-[#D95B38] text-[#B83E1D] font-bold"
                >
                  ✕ {custom}
                </button>
              ))}
          </div>
          <div className="flex gap-2">
            <input
              type="text"
              value={customDislike}
              onChange={(e) => setCustomDislike(e.target.value)}
              placeholder="自定义忌口（如：折耳根、芹菜）"
              maxLength={16}
              className="flex-1 px-3 py-2 rounded-xl bg-[#FFF9F0] border border-[#E5D3BE] text-xs"
            />
            <button
              type="button"
              onClick={addCustomDislike}
              className="px-3 py-2 rounded-xl bg-[#FEF0DC] text-[#A45609] text-xs font-bold"
            >
              添加
            </button>
          </div>
        </div>

        <div>
          <label className="block text-xs font-bold text-[#5A3E2B] mb-1">
            过敏食材提醒（会红色高亮提示给大厨）
          </label>
          <input
            type="text"
            value={allergies}
            onChange={(e) => setAllergies(e.target.value)}
            placeholder="例如：花生、海鲜、芒果（没有可留空）"
            maxLength={120}
            className="w-full px-3 py-2.5 rounded-xl bg-[#FFF9F0] border border-[#E5D3BE] text-xs"
          />
        </div>

        <div>
          <label className="block text-xs font-bold text-[#5A3E2B] mb-1">
            平时最偏爱的口味/菜系
          </label>
          <input
            type="text"
            value={favoriteNote}
            onChange={(e) => setFavoriteNote(e.target.value)}
            placeholder="例如：爱吃酸甜口、喜欢喝热汤、无肉不欢"
            maxLength={160}
            className="w-full px-3 py-2.5 rounded-xl bg-[#FFF9F0] border border-[#E5D3BE] text-xs"
          />
        </div>

        <button
          type="submit"
          disabled={savingProfile}
          className="w-full py-3 rounded-2xl bg-[#D95B38] text-white font-bold text-sm flex items-center justify-center gap-1.5 shadow-md shadow-[#D95B38]/20 disabled:opacity-60"
        >
          <Save className="w-4 h-4" />
          <span>{savingProfile ? '正在保存档案...' : '保存我的口味档案'}</span>
        </button>
      </form>

      <section className="hand-card rounded-3xl p-4 space-y-3">
        <h2 className="text-sm font-bold text-[#3A271B] flex items-center gap-1.5">
          <Users className="w-4 h-4 text-[#D95B38]" />
          <span>家庭成员口味一览（{members.length} 人）</span>
        </h2>
        <div className="space-y-2.5">
          {members.map((m) => {
            const isFounding = settings?.headChefUid === m.uid;
            return (
              <div
                key={m.uid}
                className="p-3 rounded-2xl bg-[#FFF9F0] border border-[#EFE2D2] space-y-1.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="text-xl">{m.avatar}</span>
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-[#3A271B] truncate">
                        {m.nickname}
                        {m.uid === member.uid && (
                          <span className="text-[#9A806D] font-normal ml-1">
                            (我)
                          </span>
                        )}
                      </p>
                      <p className="text-[10px] text-[#8E7360]">
                        {isFounding
                          ? '👑 创始主厨'
                          : m.role === 'chef'
                            ? '👨‍🍳 家庭大厨'
                            : '🍽️ 家庭成员'}
                        {' · '}账号 {m.username}
                      </p>
                    </div>
                  </div>
                  {isChef && m.uid !== member.uid && (
                    <div className="flex items-center gap-1.5 shrink-0">
                      {!isFounding && (
                        <button
                          type="button"
                          onClick={() => onToggleMemberChef(m)}
                          className="px-2 py-1 rounded-xl bg-[#FFFDF9] border border-[#DFC7AC] text-[10px] font-semibold text-[#5A3E2B] flex items-center gap-0.5"
                        >
                          <ShieldCheck className="w-3 h-3 text-[#D95B38]" />
                          <span>{m.role === 'chef' ? '取消大厨' : '设为大厨'}</span>
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => onResetMemberPassword(m)}
                        className="px-2 py-1 rounded-xl bg-[#FFFDF9] border border-[#DFC7AC] text-[10px] font-semibold text-[#6B5140] flex items-center gap-0.5"
                        title="帮家人重置密码"
                      >
                        <KeyRound className="w-3 h-3" />
                        <span>改密</span>
                      </button>
                    </div>
                  )}
                </div>
                <div className="flex flex-wrap gap-1 text-[10px]">
                  <span className="px-2 py-0.5 rounded-full bg-[#FEF0DC] text-[#9A550A]">
                    辣度：{m.spiceLevel}
                  </span>
                  {m.dislikes.map((d) => (
                    <span
                      key={d}
                      className="px-2 py-0.5 rounded-full bg-[#FDEAE2] text-[#B83E1D]"
                    >
                      忌：{d}
                    </span>
                  ))}
                  {m.allergies && (
                    <span className="px-2 py-0.5 rounded-full bg-[#D95B38] text-white font-bold">
                      过敏：{m.allergies}
                    </span>
                  )}
                  {m.favoriteNote && (
                    <span className="px-2 py-0.5 rounded-full bg-[#EEF7EF] text-[#2F6A37]">
                      ❤️ {m.favoriteNote}
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
};
