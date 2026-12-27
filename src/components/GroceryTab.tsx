import React, { useMemo, useState } from 'react';
import { Check, Plus, RefreshCw, Trash2, ShoppingBasket } from 'lucide-react';
import type { GroceryItem, MemberProfile, Order } from '../types';

interface GroceryTabProps {
  member: MemberProfile;
  groceryItems: GroceryItem[];
  orders: Order[];
  onAddManual: (name: string, amount: string) => Promise<void>;
  onToggleItem: (item: GroceryItem) => Promise<void>;
  onDeleteItem: (item: GroceryItem) => Promise<void>;
  onClearChecked: () => Promise<void>;
  onSyncFromOrders: () => Promise<number>;
}

export const GroceryTab: React.FC<GroceryTabProps> = ({
  member,
  groceryItems,
  orders,
  onAddManual,
  onToggleItem,
  onDeleteItem,
  onClearChecked,
  onSyncFromOrders,
}) => {
  const [name, setName] = useState('');
  const [amount, setAmount] = useState('');
  const [adding, setAdding] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [syncHint, setSyncHint] = useState('');

  const activeOrdersCount = useMemo(
    () =>
      orders.filter((o) => ['pending', 'prepping', 'cooking'].includes(o.status))
        .length,
    [orders],
  );

  const pendingItems = useMemo(
    () =>
      groceryItems
        .filter((i) => !i.checked)
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    [groceryItems],
  );

  const checkedItems = useMemo(
    () =>
      groceryItems
        .filter((i) => i.checked)
        .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)),
    [groceryItems],
  );

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    setAdding(true);
    try {
      await onAddManual(name.trim(), amount.trim() || '适量');
      setName('');
      setAmount('');
    } finally {
      setAdding(false);
    }
  };

  const handleSync = async () => {
    setSyncing(true);
    setSyncHint('');
    try {
      const added = await onSyncFromOrders();
      setSyncHint(
        added > 0
          ? `已从进行中点单合并新增 ${added} 项食材`
          : '进行中点单的食材都已经全部在清单里啦',
      );
    } finally {
      setSyncing(false);
    }
  };

  return (
    <div className="px-4 pt-4 pb-28 space-y-4">
      <div className="flex items-start justify-between gap-2">
        <div>
          <h1 className="text-xl font-bold font-serif-warm text-[#3A271B]">
            🛒 家庭买菜清单
          </h1>
          <p className="text-xs text-[#8E7360] mt-0.5">
            逛超市/菜市场时随手勾选，家人手机实时同步
          </p>
        </div>
        <button
          type="button"
          disabled={syncing}
          onClick={handleSync}
          className="px-3 py-2 rounded-2xl bg-[#FEF0DC] border border-[#E8C18B] text-[#9A550A] text-xs font-bold flex items-center gap-1.5 shrink-0 active:scale-95 transition"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${syncing ? 'animate-spin' : ''}`} />
          <span>汇总订单食材 ({activeOrdersCount})</span>
        </button>
      </div>

      {syncHint && (
        <div className="px-3.5 py-2 rounded-xl bg-[#EEF7EF] border border-[#C6E0C9] text-xs text-[#2F6A37] font-medium">
          ✨ {syncHint}
        </div>
      )}

      {/* Quick manual add form */}
      <form
        onSubmit={handleAdd}
        className="hand-card rounded-2xl p-3 flex gap-2 items-center"
      >
        <input
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="临时补记：如小葱、鸡蛋、生抽"
          maxLength={50}
          className="flex-1 min-w-0 px-3 py-2 rounded-xl bg-[#FFF9F0] border border-[#E5D3BE] text-xs focus:outline-none focus:border-[#D95B38]"
        />
        <input
          type="text"
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
          placeholder="数量"
          maxLength={40}
          className="w-20 px-2.5 py-2 rounded-xl bg-[#FFF9F0] border border-[#E5D3BE] text-xs focus:outline-none focus:border-[#D95B38]"
        />
        <button
          type="submit"
          disabled={adding || !name.trim()}
          className="w-9 h-9 rounded-xl bg-[#D95B38] text-white flex items-center justify-center shrink-0 disabled:opacity-50"
          aria-label="添加食材"
        >
          <Plus className="w-4 h-4" />
        </button>
      </form>

      {/* Pending items */}
      <section className="space-y-2.5">
        <div className="flex items-center justify-between px-1">
          <h2 className="text-xs font-bold text-[#5A3E2B]">
            待采购（{pendingItems.length}）
          </h2>
        </div>

        {pendingItems.length === 0 ? (
          <div className="hand-card rounded-2xl p-6 text-center space-y-1.5">
            <ShoppingBasket className="w-8 h-8 text-[#D6BEA4] mx-auto" />
            <p className="text-xs font-semibold text-[#6B5140]">
              当前没有待买的食材
            </p>
            <p className="text-[11px] text-[#9A806D]">
              提交点单时会自动把所需食材加到这里，也可以手动补记
            </p>
          </div>
        ) : (
          <div className="space-y-2">
            {pendingItems.map((item) => {
              const canDelete =
                member.role === 'chef' || item.createdBy === member.uid;
              return (
                <div
                  key={item.id}
                  className="hand-card rounded-2xl px-3.5 py-3 flex items-center gap-3"
                >
                  <button
                    type="button"
                    onClick={() => onToggleItem(item)}
                    className="w-6 h-6 rounded-lg border-2 border-[#D95B38]/60 bg-[#FFF9F0] flex items-center justify-center shrink-0 active:scale-90"
                    aria-label="标记已买"
                  />
                  <button
                    type="button"
                    onClick={() => onToggleItem(item)}
                    className="flex-1 min-w-0 text-left"
                  >
                    <div className="flex items-baseline gap-2">
                      <span className="text-sm font-bold text-[#3A271B] truncate">
                        {item.name}
                      </span>
                      <span className="text-xs font-semibold text-[#D95B38] shrink-0">
                        {item.amount}
                      </span>
                    </div>
                    {item.dishNames.length > 0 && (
                      <p className="text-[11px] text-[#8E7360] truncate mt-0.5">
                        用于：{item.dishNames.join('、')}
                      </p>
                    )}
                  </button>
                  {canDelete && (
                    <button
                      type="button"
                      onClick={() => onDeleteItem(item)}
                      className="p-1.5 text-[#B9A38F] hover:text-[#D95B38]"
                      aria-label="删除"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Checked items */}
      {checkedItems.length > 0 && (
        <section className="space-y-2.5 pt-2">
          <div className="flex items-center justify-between px-1">
            <h2 className="text-xs font-bold text-[#8E7360]">
              已放入菜篮（{checkedItems.length}）
            </h2>
            <button
              type="button"
              onClick={onClearChecked}
              className="text-xs font-semibold text-[#D95B38]"
            >
              清空已买
            </button>
          </div>
          <div className="space-y-2 opacity-75">
            {checkedItems.map((item) => {
              const canDelete =
                member.role === 'chef' || item.createdBy === member.uid;
              return (
                <div
                  key={item.id}
                  className="rounded-2xl bg-[#F5ECE0] border border-[#E5D7C6] px-3.5 py-2.5 flex items-center gap-3"
                >
                  <button
                    type="button"
                    onClick={() => onToggleItem(item)}
                    className="w-6 h-6 rounded-lg bg-[#4D8B55] text-white flex items-center justify-center shrink-0"
                    aria-label="取消已买"
                  >
                    <Check className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onToggleItem(item)}
                    className="flex-1 min-w-0 text-left"
                  >
                    <span className="text-sm line-through text-[#8E7360]">
                      {item.name}
                    </span>
                    <span className="text-xs text-[#A48874] ml-2">
                      {item.amount}
                    </span>
                  </button>
                  {canDelete && (
                    <button
                      type="button"
                      onClick={() => onDeleteItem(item)}
                      className="p-1.5 text-[#B9A38F] hover:text-[#D95B38]"
                      aria-label="删除"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
};
