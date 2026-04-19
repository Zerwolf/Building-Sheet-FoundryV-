const MODULE_ID = "foundry-building-sheet";

export class BuildingSheet extends ActorSheet {
  static get defaultOptions() {
    return foundry.utils.mergeObject(super.defaultOptions, {
      id: "building-sheet",
      classes: ["foundry-building-sheet", "sheet", "actor"],
      template: `modules/${MODULE_ID}/templates/building-sheet.html`,
      width: 920,
      height: 640,
      resizable: true,
      scrollY: [".building-body"]
    });
  }

  get title() {
    return `${this.actor.name} — Building`;
  }

  async getData(options = {}) {
    const context = await super.getData(options);
    const staffSlots = this.actor.getFlag(MODULE_ID, "staffSlots") ?? [];
    const description = this.actor.getFlag(MODULE_ID, "description") ?? "";

    context.moduleId = MODULE_ID;
    context.description = description;
    context.staffSlots = await Promise.all(
      staffSlots.map(async (slot, index) => {
        const item = slot?.uuid ? await foundry.utils.fromUuid(slot.uuid) : null;
        return {
          index,
          uuid: slot?.uuid ?? null,
          quantity: Number.isFinite(Number(slot?.quantity)) ? Math.max(1, Number(slot.quantity)) : 1,
          item: item
            ? {
                uuid: item.uuid ?? slot.uuid,
                id: item.id,
                name: item.name,
                img: item.img,
                type: item.type ?? "",
                system: item.system ?? {},
                documentName: item.documentName ?? "Item"
              }
            : null
        };
      })
    );
    context.staffTotal = context.staffSlots.length;
    return context;
  }

  activateListeners(html) {
    super.activateListeners(html);
    if (!this.isEditable) return;

    html.find("[data-action='add-slot']").on("click", this._onAddSlot.bind(this));
    html.find("[data-action='remove-slot']").on("click", this._onRemoveSlot.bind(this));
    html.find("[data-action='clear-slot']").on("click", this._onClearSlot.bind(this));
    html.find("[data-action='slot-drop']").on("dragover", (ev) => ev.preventDefault());
    html.find("[data-action='slot-drop']").on("drop", this._onDropStaff.bind(this));
    html.find(".staff-quantity").on("change", this._onChangeQuantity.bind(this));
  }

  async _onAddSlot(event) {
    event.preventDefault();
    const staffSlots = this.actor.getFlag(MODULE_ID, "staffSlots") ?? [];
    staffSlots.push({ uuid: null, quantity: 1 });
    await this.actor.setFlag(MODULE_ID, "staffSlots", staffSlots);
    this.render();
  }

  async _onRemoveSlot(event) {
    event.preventDefault();
    const index = Number(event.currentTarget.closest("[data-slot-index]")?.dataset?.slotIndex);
    if (!Number.isFinite(index)) return;
    const staffSlots = this.actor.getFlag(MODULE_ID, "staffSlots") ?? [];
    if (index < 0 || index >= staffSlots.length) return;
    staffSlots.splice(index, 1);
    await this.actor.setFlag(MODULE_ID, "staffSlots", staffSlots);
    this.render();
  }

  async _onClearSlot(event) {
    event.preventDefault();
    const index = Number(event.currentTarget.closest("[data-slot-index]")?.dataset?.slotIndex);
    if (!Number.isFinite(index)) return;
    const staffSlots = this.actor.getFlag(MODULE_ID, "staffSlots") ?? [];
    if (!staffSlots[index]) return;
    staffSlots[index].uuid = null;
    await this.actor.setFlag(MODULE_ID, "staffSlots", staffSlots);
    this.render();
  }

  async _onPickItem(event) {
    event.preventDefault();
    ui.notifications?.info("Drag and drop an Item onto the slot to assign it.");
  }

  async _onDropStaff(event) {
    event.preventDefault();
    const dropTarget = event.currentTarget;
    const index = Number(dropTarget.closest("[data-slot-index]")?.dataset?.slotIndex);
    if (!Number.isFinite(index)) return;

    const raw = event.originalEvent?.dataTransfer?.getData("text/plain") ?? "";
    if (!raw) return;

    let data;
    try {
      data = JSON.parse(raw);
    } catch (_error) {
      return;
    }

    if (data?.type !== "Item") return;

    const staffSlots = this.actor.getFlag(MODULE_ID, "staffSlots") ?? [];
    if (!staffSlots[index]) return;

    staffSlots[index].uuid = data.uuid ?? `Item.${data.id}`;
    await this.actor.setFlag(MODULE_ID, "staffSlots", staffSlots);
    this.render();
  }

  async _onChangeQuantity(event) {
    const index = Number(event.currentTarget.closest("[data-slot-index]")?.dataset?.slotIndex);
    if (!Number.isFinite(index)) return;

    const quantity = Math.max(1, Number(event.currentTarget.value) || 1);
    const staffSlots = this.actor.getFlag(MODULE_ID, "staffSlots") ?? [];
    if (!staffSlots[index]) return;

    staffSlots[index].quantity = quantity;
    await this.actor.setFlag(MODULE_ID, "staffSlots", staffSlots);
  }

  async _updateObject(_event, formData) {
    const description = foundry.utils.getProperty(formData, `flags.${MODULE_ID}.description`) ?? "";
    await this.actor.setFlag(MODULE_ID, "description", description);
  }
}
