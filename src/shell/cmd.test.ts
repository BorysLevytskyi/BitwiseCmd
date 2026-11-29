import { CmdShell } from "./cmd";

describe("CmdShell", () => {
    it("simple command", () => {

        const handler = {
            test1() { },
            test2() { }
        };

        vi.spyOn(handler, "test1");
        vi.spyOn(handler, "test2");

        const sut = new CmdShell();
        sut.command("test1", handler.test1);

        sut.execute("test1");

        expect(handler.test1).toHaveBeenCalled();
        expect(handler.test2).not.toHaveBeenCalled();
    });

    it("unknown command", () => {   
        const sut = new CmdShell();
        sut.execute("test1");
    });

    it("object handler", () => {   

        const handler = {
            canHandle: function(input: string) : boolean { return input === "test2"; },
            handle: function ()  { }
        };

        vi.spyOn(handler, "handle");

        const sut = new CmdShell();
        sut.command(handler);

        sut.execute("test1");

        expect(handler.handle).not.toHaveBeenCalled();

        sut.execute("test2");

        expect(handler.handle).toHaveBeenCalled();
    });
})