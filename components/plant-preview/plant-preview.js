Component({
  data: {
    isAwake: false,
    interactionText: ""
  },

  properties: {
    plant: {
      type: Object,
      value: {}
    },
    mode: {
      type: String,
      value: "large"
    },
    decoration: {
      type: Object,
      value: {}
    }
  },

  lifetimes: {
    detached() {
      if (this.interactionTimer) clearTimeout(this.interactionTimer);
    }
  },

  methods: {
    handlePlantTap() {
      const plant = this.properties.plant || {};
      const state = plant.state || {};
      const text = state.isEmpty
        ? "小盆听见啦，等你写下第一句。"
        : state.isWilted
          ? "小花轻轻动了一下，补写后会慢慢舒展。"
          : "叶子轻轻晃了一下。";
      if (this.interactionTimer) clearTimeout(this.interactionTimer);
      this.setData({
        isAwake: true,
        interactionText: text
      });
      this.triggerEvent("planttap", {
        state: state.label || "",
        text
      });
      this.interactionTimer = setTimeout(() => {
        this.setData({
          isAwake: false,
          interactionText: ""
        });
      }, 1600);
    }
  }
});
