-- Chạy trong Aseprite: đọc danh sách do build-aseprite.mjs ghi ra rồi dựng từng sprite có lớp, khung và tag.
local function split(line)
  local out = {}
  for part in (line .. "\t"):gmatch("(.-)\t") do out[#out + 1] = part end
  return out
end

local sprite, file, layer, firstLayer
for line in io.lines(app.params.list) do
  local f = split(line)
  if f[1] == "doc" then
    file = f[2]
    sprite = Sprite(tonumber(f[3]), tonumber(f[4]), ColorMode.RGB)
    for _ = 2, tonumber(f[5]) do sprite:newEmptyFrame() end
    firstLayer = sprite.layers[1]
    layer = nil
  elseif f[1] == "layer" then
    if layer == nil then
      layer = firstLayer
      for i = #layer.cels, 1, -1 do sprite:deleteCel(layer.cels[i]) end
    else
      layer = sprite:newLayer()
    end
    layer.name = f[2]
  elseif f[1] == "cel" then
    local w, h = tonumber(f[6]), tonumber(f[7])
    local handle = assert(io.open(f[3], "rb"))
    local image = Image(w, h, ColorMode.RGB)
    image.bytes = handle:read("*a")
    handle:close()
    sprite:newCel(layer, tonumber(f[2]), image, Point(tonumber(f[4]), tonumber(f[5])))
  elseif f[1] == "tag" then
    local from, to = tonumber(f[3]), tonumber(f[4])
    local tag = sprite:newTag(from, to)
    tag.name = f[2]
    for i = from, to do sprite.frames[i].duration = tonumber(f[5]) / 1000 end
  elseif f[1] == "save" then
    app.command.ColorQuantization { ui = false, maxColors = 256 }
    sprite:saveAs(file)
    print(string.format("%s  %dx%d, %d lớp, %d khung", file:match("aseprite/(.*)$"), sprite.width, sprite.height, #sprite.layers, #sprite.frames))
    sprite:close()
  end
end
