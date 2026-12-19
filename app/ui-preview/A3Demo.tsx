"use client";

import { useState } from "react";
import {
  Button,
  Card,
  Dropdown,
  DropdownContent,
  DropdownItem,
  DropdownLabel,
  DropdownSeparator,
  DropdownTrigger,
  Icon,
  ICONS,
  Input,
  Modal,
  Switch,
  type IconName,
} from "@/components/mingle-ui";

/* ВРЕМЕННАЯ демонстрация этапа A3. Удаляется вместе с папкой app/ui-preview. */
export default function A3Demo() {
  const [modalOpen, setModalOpen] = useState(false);
  const [push, setPush] = useState(true);
  const [hideOnline, setHideOnline] = useState(false);
  const [lastAction, setLastAction] = useState("—");

  return (
    <>
      <Card className="space-y-4">
        <h3 className="text-[length:var(--mingle-text-18)] font-bold">Иконки (вместо эмодзи в меню)</h3>
        <div className="grid grid-cols-4 gap-3 sm:grid-cols-6">
          {(Object.keys(ICONS) as IconName[]).map((name) => (
            <div key={name} className="flex flex-col items-center gap-1.5 text-[color:var(--mingle-text-secondary)]">
              <Icon name={name} size={24} />
              <span className="text-[length:var(--mingle-text-12)]">{name}</span>
            </div>
          ))}
        </div>
      </Card>

      <Card className="space-y-4">
        <h3 className="text-[length:var(--mingle-text-18)] font-bold">Окно, меню, переключатели</h3>

        <div className="flex flex-wrap items-center gap-3">
          <Button onClick={() => setModalOpen(true)} leftIcon={<Icon name="plus" size={18} />}>
            Открыть окно
          </Button>

          <Dropdown>
            <DropdownTrigger asChild>
              <Button variant="secondary" rightIcon={<Icon name="chevronDown" size={18} />}>
                Меню профиля
              </Button>
            </DropdownTrigger>
            <DropdownContent portal={false}>
              <DropdownLabel>Рустам</DropdownLabel>
              <DropdownItem icon={<Icon name="profile" />} onSelect={() => setLastAction("Мой профиль")}>
                Мой профиль
              </DropdownItem>
              <DropdownItem icon={<Icon name="settings" />} onSelect={() => setLastAction("Настройки")}>
                Настройки
              </DropdownItem>
              <DropdownSeparator />
              <DropdownItem destructive icon={<Icon name="logout" />} onSelect={() => setLastAction("Выйти")}>
                Выйти
              </DropdownItem>
            </DropdownContent>
          </Dropdown>
        </div>
        <p className="text-[length:var(--mingle-text-14)] text-[color:var(--mingle-text-secondary)]">
          Последнее действие в меню: <b data-testid="last-action">{lastAction}</b>
        </p>

        <div className="divide-y divide-[color:var(--mingle-border)]">
          <div className="flex items-center justify-between gap-4 py-3">
            <span className="text-[length:var(--mingle-text-15)]">Push-уведомления</span>
            <Switch label="Push-уведомления" checked={push} onCheckedChange={setPush} />
          </div>
          <div className="flex items-center justify-between gap-4 py-3">
            <span className="text-[length:var(--mingle-text-15)]">Скрыть «был онлайн»</span>
            <Switch label="Скрыть был онлайн" checked={hideOnline} onCheckedChange={setHideOnline} />
          </div>
          <div className="flex items-center justify-between gap-4 py-3">
            <span className="text-[length:var(--mingle-text-15)] opacity-60">Недоступный пункт</span>
            <Switch label="Недоступный пункт" disabled />
          </div>
        </div>
      </Card>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Редактировать статус"
        description="Его увидят люди в вашем профиле."
        footer={
          <>
            <Button variant="secondary" onClick={() => setModalOpen(false)}>
              Отмена
            </Button>
            <Button onClick={() => setModalOpen(false)}>Сохранить</Button>
          </>
        }
      >
        <div className="space-y-4 pb-2">
          <Input label="Статус" placeholder="Например: ищу компанию на выходные" data-autofocus />
          <p className="text-[length:var(--mingle-text-14)] text-[color:var(--mingle-text-secondary)]">
            Окно закрывается кнопкой «Закрыть», клавишей Esc или кликом по тёмному фону. На телефоне оно открывается на весь экран.
          </p>
        </div>
      </Modal>
    </>
  );
}