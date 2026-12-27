import React, { useState } from 'react';
import { ChefHat, KeyRound, Sparkles, User } from 'lucide-react';
import { api } from '../api';
import {
  AVATAR_OPTIONS,
  SPICE_LEVELS,
  type MemberProfile,
  type SpiceLevel,
} from '../types';

interface AuthViewProps {
  onAuthenticated: (member: MemberProfile) => void;
}

export const AuthView: React.FC<AuthViewProps> = ({ onAuthenticated }) => {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [nickname, setNickname] = useState('');
  const [avatar, setAvatar] = useState('👨‍🍳');
  const [spiceLevel, setSpiceLevel] = useState<SpiceLevel>('微辣');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    const cleanUser = username.trim();
    if (cleanUser.length < 2) {
      setErrorMsg('请输入至少 2 位自定义账号（字母、数字或中文都可以）');
      return;
    }
    if (password.length < 6) {
      setErrorMsg('密码至少需要 6 位哦');
      return;
    }

    setSubmitting(true);
    try {
      if (mode === 'login') {
        const res = await api.login({ username: cleanUser, password });
        onAuthenticated(res.member);
      } else {
        const res = await api.register({
          username: cleanUser,
          password,
          nickname: nickname.trim() || cleanUser,
          avatar,
          spiceLevel,
        });
        onAuthenticated(res.member);
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : '操作失败，请重试');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen w-full max-w-[480px] mx-auto paper-surface flex flex-col justify-between shadow-xl">
      <div>
        <div className="relative h-48 w-full overflow-hidden">
          <img
            src="/images/kitchen-banner.webp"
            alt="小罗私房菜温馨厨房"
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#FFF9F0] via-[#FFF9F0]/25 to-black/15" />
          <div className="absolute bottom-3 left-5 right-5 flex items-end justify-between">
            <div>
              <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#D95B38] text-white text-xs font-medium shadow-sm mb-1.5">
                <ChefHat className="w-3.5 h-3.5" />
                <span>家庭专属点餐小馆</span>
              </div>
              <h1 className="text-2xl font-bold font-serif-warm text-[#3A271B] tracking-wide">
                小罗私房菜
              </h1>
            </div>
            <span className="text-3xl drop-shadow-sm">🥘</span>
          </div>
        </div>

        <div className="px-5 pt-2 pb-6">
          <p className="text-xs text-[#7D6352] mb-4 leading-relaxed">
            用家人自定义的账号密码直接登录点菜、看后厨进度与同步买菜清单。
            <span className="text-[#C84A27] font-medium">
              首位注册的成员将自动成为本店大厨。
            </span>
          </p>

          <div className="grid grid-cols-2 p-1 rounded-2xl bg-[#F2E6D6] mb-5">
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setErrorMsg('');
              }}
              className={`py-2.5 text-sm font-semibold rounded-xl transition-all ${
                mode === 'login'
                  ? 'bg-[#FFFDF9] text-[#D95B38] shadow-sm'
                  : 'text-[#7D6352]'
              }`}
            >
              家人登录
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('register');
                setErrorMsg('');
              }}
              className={`py-2.5 text-sm font-semibold rounded-xl transition-all ${
                mode === 'register'
                  ? 'bg-[#FFFDF9] text-[#D95B38] shadow-sm'
                  : 'text-[#7D6352]'
              }`}
            >
              注册新成员
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-3.5">
            <div>
              <label className="block text-xs font-semibold text-[#5A3E2B] mb-1">
                自定义账号（如 xiaoluo、妈妈、老爸）
              </label>
              <div className="relative">
                <User className="w-4 h-4 text-[#A48874] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  autoComplete="username"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="请输入自定义账号名"
                  maxLength={32}
                  className="w-full pl-10 pr-3.5 py-3 rounded-2xl bg-[#FFFDF9] border border-[#E5D3BE] text-sm text-[#3A271B] focus:outline-none focus:border-[#D95B38] focus:ring-2 focus:ring-[#D95B38]/15"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#5A3E2B] mb-1">
                登录密码（至少 6 位）
              </label>
              <div className="relative">
                <KeyRound className="w-4 h-4 text-[#A48874] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="password"
                  autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="请输入 6 位以上密码"
                  maxLength={72}
                  className="w-full pl-10 pr-3.5 py-3 rounded-2xl bg-[#FFFDF9] border border-[#E5D3BE] text-sm text-[#3A271B] focus:outline-none focus:border-[#D95B38] focus:ring-2 focus:ring-[#D95B38]/15"
                />
              </div>
            </div>

            {mode === 'register' && (
              <>
                <div>
                  <label className="block text-xs font-semibold text-[#5A3E2B] mb-1">
                    你在家里的称呼（可选，默认同账号名）
                  </label>
                  <input
                    type="text"
                    value={nickname}
                    onChange={(e) => setNickname(e.target.value)}
                    placeholder="比如：罗大厨、老婆、妈妈、小宝"
                    maxLength={30}
                    className="w-full px-3.5 py-3 rounded-2xl bg-[#FFFDF9] border border-[#E5D3BE] text-sm text-[#3A271B] focus:outline-none focus:border-[#D95B38]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#5A3E2B] mb-1.5">
                    选一个可爱头像
                  </label>
                  <div className="flex flex-wrap gap-2">
                    {AVATAR_OPTIONS.map((emoji) => (
                      <button
                        key={emoji}
                        type="button"
                        onClick={() => setAvatar(emoji)}
                        className={`w-10 h-10 rounded-2xl text-xl flex items-center justify-center border transition-transform ${
                          avatar === emoji
                            ? 'bg-[#FDEAE2] border-[#D95B38] scale-105 shadow-sm'
                            : 'bg-[#FFFDF9] border-[#EADAC6]'
                        }`}
                      >
                        {emoji}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#5A3E2B] mb-1.5">
                    默认吃辣程度（之后可在口味档案随时改）
                  </label>
                  <div className="grid grid-cols-4 gap-2">
                    {SPICE_LEVELS.map((lvl) => (
                      <button
                        key={lvl}
                        type="button"
                        onClick={() => setSpiceLevel(lvl)}
                        className={`py-2 rounded-xl text-xs font-medium border transition-colors ${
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
              </>
            )}

            {errorMsg && (
              <div
                role="alert"
                className="p-3.5 rounded-2xl bg-[#FEF0EC] border border-[#F2B8A6] text-xs text-[#9E2F12] font-medium"
              >
                {errorMsg}
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-3.5 rounded-2xl bg-[#D95B38] hover:bg-[#C24B29] active:scale-[0.99] text-white font-bold text-sm shadow-md shadow-[#D95B38]/25 flex items-center justify-center gap-2 transition disabled:opacity-60"
            >
              <Sparkles className="w-4 h-4" />
              <span>
                {submitting
                  ? '正在开门迎客...'
                  : mode === 'login'
                    ? '进入小罗私房菜'
                    : '注册并入座'}
              </span>
            </button>
          </form>
        </div>
      </div>

      <div className="px-6 pb-6 text-center text-[11px] text-[#9A806D]">
        暖胃又暖心 · 一家人围坐吃饭就是最好的时光
      </div>
    </div>
  );
};
